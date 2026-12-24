import validator from 'validator'
import bcrypt from 'bcrypt'
import userModel from '../models/userModel.js'
import jwt from 'jsonwebtoken' 
import { v2 as cloudinary } from 'cloudinary'
import doctorModel from '../models/doctorModel.js'
import appointmentModel from '../models/appointmentModel.js'
import Stripe from "stripe";
import { enrichAppointmentsWithLatestMedia } from '../utils/enrichAppointments.js'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

// API to register user
const registerUser = async (req, res) => {
    try {
        
        const { name, email, password} = req.body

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
        
        const token = jwt.sign({id: user._id}, process.env.JWT_SECRET_KEY)

        res.json({success: true, token})

    } catch (error) {
        console.log(error)
        res.json({success: false, message: error.message})
    }
}

// API for user login
const loginUser = async (req, res) => {

    try {

        const {email, password} = req.body
        const user = await userModel.findOne({email})

        if (!user) {
            return res.json({success: false, message: "User does not exist"})
        }

        const isMatch = await bcrypt.compare(password, user.password)

        if (isMatch) {
            const token = jwt.sign({id:user._id}, process.env.JWT_SECRET_KEY)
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

// API to book appointment
const bookAppointment = async (req, res) => {
    try {

        const userId = req.userId
        const { docId, slotDate, slotTime, visitType, symptoms } = req.body

        const docData = await doctorModel.findById(docId).select('-password')

        if (!docData) {
            return res.json({success: false, message: 'Doctor not found'})
        }

        if (!docData.available) {
            return res.json({success: false, message: 'Doctor not available'})
        }

        let slots_booked = { ...(docData.slots_booked || {}) }

        // Checking for slots availability
        if (slots_booked[slotDate]) {
            if (slots_booked[slotDate].includes(slotTime)) {
                return res.json({success: false, message: 'Slot not available'})
            } else {
                slots_booked[slotDate] = [...slots_booked[slotDate], slotTime]
            }
        } else {
            slots_booked[slotDate] = [slotTime]
        }

        const userData = await userModel.findById(userId).select('-password')

        const docSnapshot = docData.toObject()
        delete docSnapshot.slots_booked

        const normalizedVisitType = visitType === 'Video Consultation' ? 'Video Consultation' : 'In-Clinic'
        const normalizedSymptoms = typeof symptoms === 'string' ? symptoms.trim().slice(0, 500) : ''

        const appointmentData = {
            userId,
            docId,
            userData,
            docData: docSnapshot,
            amount: docData.fees,
            slotTime,
            slotDate,
            visitType: normalizedVisitType,
            symptoms: normalizedSymptoms,
            date: Date.now()
        }

        const newAppointment = new appointmentModel(appointmentData)
        await newAppointment.save()

        // Save new slots data in docData
        await doctorModel.findByIdAndUpdate(docId, {slots_booked})
        
        res.json({success: true, message: 'Appointment Booked'})

    } catch (error) {
        console.log(error)
        res.json({success: false, message: error.message})
    }
}

// API to reschedule an upcoming appointment
const rescheduleAppointment = async (req, res) => {
    try {
        const userId = req.userId
        const { appointmentId, slotDate, slotTime } = req.body

        if (!appointmentId || !slotDate || !slotTime) {
            return res.json({ success: false, message: 'Missing slot details' })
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

        const doctorData = await doctorModel.findById(appointmentData.docId)
        if (!doctorData || !doctorData.available) {
            return res.json({ success: false, message: 'Doctor not available for rescheduling' })
        }

        const slots_booked = { ...(doctorData.slots_booked || {}) }
        const targetSlots = Array.isArray(slots_booked[slotDate]) ? slots_booked[slotDate] : []

        if (targetSlots.includes(slotTime)) {
            return res.json({ success: false, message: 'Selected time slot is already booked' })
        }

        // Release previous slot and reserve new slot
        const oldDate = appointmentData.slotDate
        const oldTime = appointmentData.slotTime
        if (Array.isArray(slots_booked[oldDate])) {
            slots_booked[oldDate] = slots_booked[oldDate].filter((t) => t !== oldTime)
        }
        slots_booked[slotDate] = [...(Array.isArray(slots_booked[slotDate]) ? slots_booked[slotDate] : []), slotTime]

        await doctorModel.findByIdAndUpdate(doctorData._id, { slots_booked })
        await appointmentModel.findByIdAndUpdate(appointmentId, { slotDate, slotTime })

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

        res.json({ success: true, url: session.url });

    } catch (error) {
        console.log(error);
        res.json({ success: false, message: error.message });
    }
};

// API to verify payment
const verifyStripe = async (req, res) => {
    try {

        const { appointmentId } = req.body;

        const appointmentData = await appointmentModel.findById(appointmentId);

        if (!appointmentData) {
            return res.json({ success: false, message: "Appointment not found" });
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
    verifyStripe
}