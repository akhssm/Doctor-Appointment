import validator from 'validator'
import bcrypt from 'bcrypt'
import userModel from '../models/userModel.js'
import jwt from 'jsonwebtoken' 
import { v2 as cloudinary } from 'cloudinary'
import doctorModel from '../models/doctorModel.js'
import appointmentModel from '../models/appointmentModel.js'
import Stripe from "stripe";
import { enrichAppointmentsWithLatestMedia } from '../utils/enrichAppointments.js'

const getStripeClient = () =>
    process.env.STRIPE_SECRET_KEY ? new Stripe(process.env.STRIPE_SECRET_KEY) : null;

export const isValidSlotKey = (slotDate, slotTime) =>
    /^\d{1,2}_\d{1,2}_\d{4}$/.test(String(slotDate)) &&
    typeof slotTime === 'string' &&
    slotTime.trim().length > 0 &&
    !slotTime.includes('$') &&
    !slotTime.includes('.');

// API to register user
const registerUser = async (req, res) => {
    try {
        
        const { name, email, password} = req.body || {}

        if (!name || !password || !email) {
            return res.json({success: false, message: "Missing Details"})
        } 

        // Validating email format
        if (!validator.isEmail(email)) {
            return res.json({success: false, message: "Enter a valid email"})
        }

        // Validating strong password
        if (password.length < 8) {
            return res.json({success: false, message: "Enter a strong password"})
        }

        // Hashing user password
        const salt = await bcrypt.genSalt(10)
        const hashedPassword = await bcrypt.hash(password, salt)

        const userData = {
            name,
            email,
            password : hashedPassword
        }

        const newUser = new userModel(userData)
        const user = await newUser.save()
        
        const token = jwt.sign(
            { id: user._id, role: 'user' },
            process.env.JWT_SECRET_KEY,
            { expiresIn: '7d' }
        )

        res.json({success: true, token})

    } catch (error) {
        console.log(error)
        res.json({success: false, message: error.message})
    }
}

// API for user login
const loginUser = async (req, res) => {

    try {

        const { email, password } = req.body || {}
        if (!email || !password) {
            return res.json({success: false, message: "Email and password are required"})
        }

        const user = await userModel.findOne({email})

        if (!user) {
            return res.json({success: false, message: "User does not exist"})
        }

        const isMatch = await bcrypt.compare(password, user.password)

        if (isMatch) {
            const token = jwt.sign(
                { id: user._id, role: 'user' },
                process.env.JWT_SECRET_KEY,
                { expiresIn: '7d' }
            )
            res.json({success: true, token})
        } else {
            res.json({success: false, message: "Invalid credentials"})
        }
        
    } catch (error) {
        console.log(error)
        res.json({success: false, message: error.message})
    }
}

// API to get profile data
const getProfile = async (req, res) => {

    try {

        const userId = req.userId
        const userData = await userModel.findById(userId).select('-password')

        res.json({success:true, userData})
        
    } catch (error) {
        console.log(error)
        res.json({success: false, message: error.message})
    }
}

// API to update user profile
const updateProfile = async (req, res) => {
    try {

        const userId = req.userId
        const { name, phone, address, dob, gender } = req.body
        const imageFile = req.file

        if (!name || !phone || !dob || !gender) {
            return res.json({success: false, message: "Data Missing"})
        }

        const updateFields = { name, phone, address: JSON.parse(address), dob, gender }

        if (imageFile) {

            // Upload image to cloudinary
            const imageUpload = await cloudinary.uploader.upload(imageFile.path, {resource_type:'image'})
            updateFields.image = imageUpload.secure_url
        }

        const updatedUser = await userModel.findByIdAndUpdate(userId, updateFields, { new: true }).select('-password')

        if (updatedUser) {
            await appointmentModel.updateMany({ userId }, { $set: { userData: updatedUser } })
        }

        res.json({success: true, message: "Profile Updated"})
        
    } catch (error) {
        console.log(error)
        res.json({success: false, message: error.message})
    }
}

// API to book appointment (atomic slot claim prevents concurrent double-booking)
const bookAppointment = async (req, res) => {
    try {

        const userId = req.userId
        const { docId, slotDate, slotTime, visitType, symptoms } = req.body || {}

        if (!docId || !isValidSlotKey(slotDate, slotTime)) {
            return res.json({success: false, message: 'Invalid doctor or time slot format'})
        }

        const reservedDoc = await doctorModel
            .findOneAndUpdate(
                {
                    _id: docId,
                    available: true,
                    [`slots_booked.${slotDate}`]: { $ne: slotTime },
                },
                {
                    $addToSet: { [`slots_booked.${slotDate}`]: slotTime },
                },
                { new: true }
            )
            .select('-password')

        if (!reservedDoc) {
            const existingDoc = await doctorModel.findById(docId).select('available')
            if (!existingDoc) {
                return res.json({success: false, message: 'Doctor not found'})
            }
            if (!existingDoc.available) {
                return res.json({success: false, message: 'Doctor not available'})
            }
            return res.json({success: false, message: 'Slot not available'})
        }

        const userData = await userModel.findById(userId).select('-password')
        const docSnapshot = typeof reservedDoc.toObject === 'function' ? reservedDoc.toObject() : { ...reservedDoc }
        delete docSnapshot.slots_booked

        const normalizedVisitType = visitType === 'Video Consultation' ? 'Video Consultation' : 'In-Clinic'
        const normalizedSymptoms = typeof symptoms === 'string' ? symptoms.trim().slice(0, 500) : ''

        const appointmentData = {
            userId,
            docId,
            userData,
            docData: docSnapshot,
            amount: docSnapshot.fees,
            slotTime,
            slotDate,
            visitType: normalizedVisitType,
            symptoms: normalizedSymptoms,
            date: Date.now()
        }

        try {
            const newAppointment = new appointmentModel(appointmentData)
            await newAppointment.save()
        } catch (saveErr) {
            await doctorModel.findByIdAndUpdate(docId, {
                $pull: { [`slots_booked.${slotDate}`]: slotTime },
            })
            throw saveErr
        }

        res.json({success: true, message: 'Appointment Booked'})

    } catch (error) {
        console.log(error)
        res.json({success: false, message: error.message})
    }
}

// API to reschedule an upcoming appointment atomically
const rescheduleAppointment = async (req, res) => {
    try {
        const userId = req.userId
        const { appointmentId, slotDate, slotTime } = req.body || {}

        if (!appointmentId || !isValidSlotKey(slotDate, slotTime)) {
            return res.json({ success: false, message: 'Missing or invalid slot details' })
        }

        const appointmentData = await appointmentModel.findById(appointmentId)
        if (!appointmentData || appointmentData.userId !== userId) {
            return res.json({ success: false, message: 'Unauthorized action' })
        }

        if (appointmentData.cancelled || appointmentData.isCompleted) {
            return res.json({ success: false, message: 'Completed or cancelled appointments cannot be rescheduled' })
        }

        if (appointmentData.slotDate === slotDate && appointmentData.slotTime === slotTime) {
            return res.json({ success: false, message: 'Please select a different date or time slot' })
        }

        const claimedDoc = await doctorModel.findOneAndUpdate(
            {
                _id: appointmentData.docId,
                available: true,
                [`slots_booked.${slotDate}`]: { $ne: slotTime },
            },
            {
                $addToSet: { [`slots_booked.${slotDate}`]: slotTime },
            },
            { new: true }
        )

        if (!claimedDoc) {
            const doctorCheck = await doctorModel.findById(appointmentData.docId).select('available')
            if (!doctorCheck || !doctorCheck.available) {
                return res.json({ success: false, message: 'Doctor not available for rescheduling' })
            }
            return res.json({ success: false, message: 'Selected time slot is already booked' })
        }

        const oldDate = appointmentData.slotDate
        const oldTime = appointmentData.slotTime

        try {
            await appointmentModel.findByIdAndUpdate(appointmentId, { slotDate, slotTime })
        } catch (err) {
            await doctorModel.findByIdAndUpdate(appointmentData.docId, {
                $pull: { [`slots_booked.${slotDate}`]: slotTime },
            })
            throw err
        }

        if (isValidSlotKey(oldDate, oldTime)) {
            await doctorModel.findByIdAndUpdate(appointmentData.docId, {
                $pull: { [`slots_booked.${oldDate}`]: oldTime },
            })
        }

        res.json({ success: true, message: 'Appointment rescheduled successfully' })
    } catch (error) {
        console.log(error)
        res.json({ success: false, message: error.message })
    }
}

// API to toggle favorite doctor for a patient
const toggleFavoriteDoctor = async (req, res) => {
    try {
        const userId = req.userId
        const { docId } = req.body

        if (!docId) {
            return res.json({ success: false, message: 'Doctor ID is required' })
        }

        const user = await userModel.findById(userId)
        if (!user) {
            return res.json({ success: false, message: 'User not found' })
        }

        const currentFavorites = Array.isArray(user.favoriteDoctors) ? user.favoriteDoctors : []
        const exists = currentFavorites.includes(docId)
        const favoriteDoctors = exists
            ? currentFavorites.filter((id) => id !== docId)
            : [...currentFavorites, docId]

        await userModel.findByIdAndUpdate(userId, { favoriteDoctors })

        res.json({
            success: true,
            favoriteDoctors,
            isFavorite: !exists,
            message: exists ? 'Removed from saved doctors' : 'Added to saved doctors'
        })
    } catch (error) {
        console.log(error)
        res.json({ success: false, message: error.message })
    }
}

// API to submit verified patient review after completed appointment
const submitDoctorReview = async (req, res) => {
    try {
        const userId = req.userId
        const { appointmentId, rating, comment } = req.body

        const numericRating = Number(rating)
        if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
            return res.json({ success: false, message: 'Please select a star rating from 1 to 5' })
        }

        const appointmentData = await appointmentModel.findById(appointmentId)
        if (!appointmentData || appointmentData.userId !== userId) {
            return res.json({ success: false, message: 'Unauthorized action' })
        }

        if (!appointmentData.isCompleted || appointmentData.cancelled) {
            return res.json({ success: false, message: 'Only completed appointments can be reviewed' })
        }

        if (appointmentData.rating) {
            return res.json({ success: false, message: 'You have already reviewed this appointment' })
        }

        const [user, doctor] = await Promise.all([
            userModel.findById(userId).select('name image'),
            doctorModel.findById(appointmentData.docId)
        ])

        if (!doctor) {
            return res.json({ success: false, message: 'Doctor not found' })
        }

        const cleanComment = typeof comment === 'string' ? comment.trim().slice(0, 500) : ''
        const reviewEntry = {
            appointmentId,
            userId,
            userName: user?.name || 'Verified Patient',
            userImage: user?.image || '',
            rating: numericRating,
            comment: cleanComment,
            createdAt: Date.now()
        }

        const updatedReviews = [reviewEntry, ...(Array.isArray(doctor.reviews) ? doctor.reviews : [])]
        const reviewCount = updatedReviews.length
        const averageRating = Number(
            (updatedReviews.reduce((sum, item) => sum + Number(item.rating || 0), 0) / reviewCount).toFixed(1)
        )

        await doctorModel.findByIdAndUpdate(doctor._id, {
            reviews: updatedReviews,
            reviewCount,
            averageRating
        })

        await appointmentModel.findByIdAndUpdate(appointmentId, {
            rating: numericRating,
            reviewComment: cleanComment
        })

        res.json({
            success: true,
            message: 'Thank you for rating your consultation',
            averageRating,
            reviewCount
        })
    } catch (error) {
        console.log(error)
        res.json({ success: false, message: error.message })
    }
}

// API to change patient password securely
const changePassword = async (req, res) => {
    try {
        const userId = req.userId
        const { currentPassword, newPassword } = req.body

        if (!currentPassword || !newPassword) {
            return res.json({ success: false, message: 'Both current and new password are required' })
        }

        if (newPassword.length < 8) {
            return res.json({ success: false, message: 'New password must be at least 8 characters' })
        }

        if (currentPassword === newPassword) {
            return res.json({ success: false, message: 'New password must be different from current password' })
        }

        const user = await userModel.findById(userId)
        if (!user) {
            return res.json({ success: false, message: 'User not found' })
        }

        const isMatch = await bcrypt.compare(currentPassword, user.password)
        if (!isMatch) {
            return res.json({ success: false, message: 'Current password is incorrect' })
        }

        const salt = await bcrypt.genSalt(10)
        const hashedPassword = await bcrypt.hash(newPassword, salt)

        await userModel.findByIdAndUpdate(userId, { password: hashedPassword })

        res.json({ success: true, message: 'Password updated successfully' })
    } catch (error) {
        console.log(error)
        res.json({ success: false, message: error.message })
    }
}

// API to get user appointments for frontend my-appointmnet page
const listAppointment = async (req, res) => {

    try {

        const userId = req.userId
        const appointments = await appointmentModel.find({userId})
        const enriched = await enrichAppointmentsWithLatestMedia(appointments)

        res.json({success: true, appointments: enriched})
        
    } catch (error) {
        console.log(error)
        res.json({success: false, message: error.message})
    }
}

// API to cancel appointment
const cancelAppointment = async (req, res) => {
    try {

        const userId = req.userId
        const { appointmentId } = req.body

        const appointmentData = await appointmentModel.findById(appointmentId)

        // Verify appointment user
        if (appointmentData.userId !== userId) {
            return res.json({success: false, message: 'Unauthorized action'})
        }

        await appointmentModel.findByIdAndUpdate(appointmentId, {cancelled: true})

        // Releasing doctor slot
        const {docId, slotDate, slotTime} = appointmentData

        const doctorData = await doctorModel.findById(docId)

        let slots_booked = doctorData.slots_booked

        slots_booked[slotDate] = slots_booked[slotDate].filter(e => e !== slotTime)

        await doctorModel.findByIdAndUpdate(docId, {slots_booked})

        res.json({success: true, message: 'Appointment Cancelled'})
        
    } catch (error) {
        console.log(error)
        res.json({success: false, message: error.message})
    }
}

// API to create Stripe Checkout session
const stripePayment = async (req, res) => {
    try {

        const { appointmentId } = req.body;
        const userId = req.userId;

        const appointmentData = await appointmentModel.findById(appointmentId);

        if (!appointmentData || appointmentData.cancelled) {
            return res.json({ success: false, message: "Invalid Appointment" });
        }

        if (appointmentData.payment) {
            return res.json({ success: false, message: "Already Paid" });
        }

        const requestOrigin = req.headers.origin;
        const frontendUrl = (
            requestOrigin && /^https?:\/\//i.test(requestOrigin)
                ? requestOrigin
                : process.env.FRONTEND_URL || "http://localhost:5173"
        ).replace(/\/+$/, "");

        const stripe = getStripeClient();
        if (!stripe) {
            return res.json({ success: false, message: "Stripe is not configured on the server" });
        }

        // Create Stripe Checkout Session
        const session = await stripe.checkout.sessions.create({
            payment_method_types: ["card"],
            line_items: [
                {
                    price_data: {
                        currency: "inr",
                        product_data: {
                            name: "Doctor Appointment Fees",
                        },
                        unit_amount: appointmentData.amount * 100, // convert to paise
                    },
                    quantity: 1,
                },
            ],
            mode: "payment",
            success_url: `${frontendUrl}/my-appointments?success=true&appointmentId=${appointmentId}`,
            cancel_url: `${frontendUrl}/my-appointments?success=false`,
            metadata: {
                appointmentId: appointmentId,
                userId: userId
            }
        });

        await appointmentModel.findByIdAndUpdate(appointmentId, {
            stripeSessionId: session.id
        });

        res.json({ success: true, url: session.url });

    } catch (error) {
        console.log(error);
        res.json({ success: false, message: error.message });
    }
};

// API to verify Stripe payment status securely
const verifyStripe = async (req, res) => {
    try {

        const { appointmentId } = req.body || {};
        const userId = req.userId;

        const appointmentData = await appointmentModel.findById(appointmentId);

        if (!appointmentData || appointmentData.userId !== userId) {
            return res.json({ success: false, message: "Appointment not found" });
        }

        if (appointmentData.payment) {
            return res.json({ success: true, message: "Payment Successful" });
        }

        const stripe = getStripeClient();
        if (appointmentData.stripeSessionId && stripe) {
            const session = await stripe.checkout.sessions.retrieve(appointmentData.stripeSessionId);
            if (session?.payment_status !== "paid") {
                return res.json({ success: false, message: "Payment not completed yet" });
            }
        } else if (!appointmentData.stripeSessionId) {
            return res.json({ success: false, message: "No Stripe payment session found" });
        }

        await appointmentModel.findByIdAndUpdate(appointmentId, {
            payment: true
        });

        res.json({ success: true, message: "Payment Successful" });

    } catch (error) {
        console.log(error);
        res.json({ success: false, message: error.message });
    }
};

// Stripe Webhook endpoint for reliable out-of-band payment confirmation
const stripeWebhook = async (req, res) => {
    const stripe = getStripeClient();
    if (!stripe) {
        return res.status(503).json({ success: false, message: "Stripe not configured" });
    }

    try {
        const signature = req.headers["stripe-signature"];
        let event;

        if (process.env.STRIPE_WEBHOOK_SECRET) {
            if (!signature) {
                return res.status(400).send("Missing stripe-signature header");
            }
            event = stripe.webhooks.constructEvent(
                req.body,
                signature,
                process.env.STRIPE_WEBHOOK_SECRET
            );
        } else {
            event = JSON.parse(req.body.toString("utf8"));
        }

        if (event?.type === "checkout.session.completed") {
            const session = event.data?.object;
            const appointmentId = session?.metadata?.appointmentId;
            if (appointmentId && session?.payment_status === "paid") {
                await appointmentModel.findByIdAndUpdate(appointmentId, {
                    payment: true,
                    stripeSessionId: session.id || ""
                });
            }
        }

        return res.json({ received: true });
    } catch (error) {
        console.log("Stripe webhook error:", error.message);
        return res.status(400).send(`Webhook Error: ${error.message}`);
    }
};

export {
    registerUser,
    loginUser,
    getProfile,
    updateProfile,
    bookAppointment,
    listAppointment,
    cancelAppointment,
    rescheduleAppointment,
    toggleFavoriteDoctor,
    submitDoctorReview,
    changePassword,
    stripePayment,
    verifyStripe,
    stripeWebhook
}