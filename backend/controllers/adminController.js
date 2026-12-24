import validator from "validator";
import bcrypt from "bcrypt";
import { v2 as cloudinary } from "cloudinary";
import doctorModel from "../models/doctorModel.js";
import jwt from "jsonwebtoken";
import appointmentModel from "../models/appointmentModel.js";
import userModel from "../models/userModel.js";
import { enrichAppointmentsWithLatestMedia } from "../utils/enrichAppointments.js";


// API for adding doctor
const addDoctor = async (req, res) => {

    try {

        const { name, email, password, speciality, degree, experience, about, fees, address } = req.body;
        const imageFile = req.file;

        // checking for all fields to add doctor
        if (!name || !email || !password || !speciality || !degree || !experience || !about || !fees || !address) {
            return res.json({ success: false, message: "All fields are required" });
        }

        if (!imageFile) {
            return res.json({ success: false, message: "Doctor profile image is required" });
        }

        // validating email file
        if (!validator.isEmail(email)) {
            return res.json({ success: false, message: "Invalid email address" });
        }

        // validating Strong password
        if(password.length < 8) {
            return res.json({ success: false, message: "Password must be at least 8 characters long" });
        }

        const existingDoctor = await doctorModel.findOne({ email });
        if (existingDoctor) {
            return res.json({ success: false, message: "A doctor with this email already exists" });
        }

        // hashing doctor password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // upload image to cloudinary
        const imageUpload = await cloudinary.uploader.upload(imageFile.path, {resource_type: "image"})
        const imageUrl = imageUpload.secure_url;

        const doctorData = {
            name,
            email,
            image: imageUrl,
            password: hashedPassword,
            speciality,
            degree,
            experience,
            about,
            fees: Number(fees),
            address: JSON.parse(address),
            date: Date.now(),
        }

        const newDoctor = new doctorModel(doctorData);
        await newDoctor.save();

        res.json({ success: true, message: "Doctor added successfully" });

    } catch (error) {
        console.log(error)
        if (error?.code === 11000) {
            return res.json({ success: false, message: "A doctor with this email already exists" });
        }
        res.json({ success: false, message: "Error adding doctor" });
    }
        
}      

// API For admin login
const loginAdmin = async (req, res) => {
    try {
        const { email, password } = req.body || {};

        if (!email || !password) {
            return res.json({ success: false, message: "Email and password are required" });
        }

        if (email === process.env.ADMIN_EMAIL && password === process.env.ADMIN_PASSWORD) {
            const token = jwt.sign(
                { role: "admin", email },
                process.env.JWT_SECRET_KEY,
                { expiresIn: "7d" }
            );
            res.json({ success: true, message: "Admin login successful", token });

        } else {
            res.json({ success: false, message: "Invalid email or password" });
        }

    } catch (error) {
        console.log(error)
        res.json({ success: false, message: "Error logging in" });
    }
}

// API to  get all doctors list for admin panel
const allDoctors = async (req, res) => {
    try {
        const doctors = await doctorModel.find({}).select('-password');
        res.json({ success: true, doctors })
        
    } catch (error) {
        console.log(error)
        res.json({ success: false, message: "Error fetching doctors" });
    }
}

// API to get all appointments list
const appointmentsAdmin = async (req, res) => {

    try {

        const appointments = await appointmentModel.find({});
        const enriched = await enrichAppointmentsWithLatestMedia(appointments);
        res.json({success: true, appointments: enriched})
        
    } catch (error) {
        console.log(error)
        res.json({success: false, message: error.message})
    }
}

// API to cancel Appointments
const appointmentCancel = async (req, res) => {
    try {

        const { appointmentId } = req.body

        const appointmentData = await appointmentModel.findById(appointmentId)
        if (!appointmentData) {
            return res.json({ success: false, message: "Appointment not found" })
        }

        await appointmentModel.findByIdAndUpdate(appointmentId, {cancelled: true})

        // Releasing doctor slot
        const {docId, slotDate, slotTime} = appointmentData

        const doctorData = await doctorModel.findById(docId)
        if (doctorData) {
            const slots_booked = { ...(doctorData.slots_booked || {}) }
            if (Array.isArray(slots_booked[slotDate])) {
                slots_booked[slotDate] = slots_booked[slotDate].filter(e => e !== slotTime)
                await doctorModel.findByIdAndUpdate(docId, {slots_booked})
            }
        }

        res.json({success: true, message: 'Appointment Cancelled'})
        
    } catch (error) {
        console.log(error)
        res.json({success: false, message: error.message})
    }
}

// API to edit doctor details or reset password from Admin panel
const updateDoctor = async (req, res) => {
    try {
        const { docId, name, speciality, degree, experience, about, fees, address, available, newPassword } = req.body
        const imageFile = req.file

        if (!docId) {
            return res.json({ success: false, message: "Doctor ID is required" })
        }

        if (!name || !speciality || !degree || !experience || !about || !fees) {
            return res.json({ success: false, message: "All doctor profile fields are required" })
        }

        const numericFee = Number(fees)
        if (Number.isNaN(numericFee) || numericFee <= 0) {
            return res.json({ success: false, message: "Consultation fee must be greater than 0" })
        }

        const parsedAddress = typeof address === "string" ? JSON.parse(address) : address
        const parsedAvailable = typeof available === "string" ? available === "true" : Boolean(available)

        const updateFields = {
            name: name.trim(),
            speciality,
            degree: degree.trim(),
            experience: experience.trim(),
            about: about.trim(),
            fees: numericFee,
            address: parsedAddress,
            available: parsedAvailable,
        }

        if (typeof newPassword === "string" && newPassword.trim()) {
            if (newPassword.trim().length < 8) {
                return res.json({ success: false, message: "New password must be at least 8 characters long" })
            }
            const salt = await bcrypt.genSalt(10)
            updateFields.password = await bcrypt.hash(newPassword.trim(), salt)
        }

        if (imageFile) {
            const imageUpload = await cloudinary.uploader.upload(imageFile.path, { resource_type: "image" })
            updateFields.image = imageUpload.secure_url
        }

        const updatedDoctor = await doctorModel
            .findByIdAndUpdate(docId, updateFields, { new: true })
            .select(["-password", "-slots_booked"])

        if (!updatedDoctor) {
            return res.json({ success: false, message: "Doctor not found" })
        }

        await appointmentModel.updateMany({ docId }, { $set: { docData: updatedDoctor } })

        res.json({ success: true, message: "Doctor updated successfully", doctor: updatedDoctor })
    } catch (error) {
        console.log(error)
        res.json({ success: false, message: error.message })
    }
}

// API to remove a doctor from Admin panel
const deleteDoctor = async (req, res) => {
    try {
        const { docId } = req.body
        if (!docId) {
            return res.json({ success: false, message: "Doctor ID is required" })
        }

        const activeCount = await appointmentModel.countDocuments({
            docId,
            cancelled: false,
            isCompleted: false,
        })

        if (activeCount > 0) {
            return res.json({
                success: false,
                message: `Cannot remove doctor with ${activeCount} upcoming appointment(s). Cancel or complete them first.`
            })
        }

        const deleted = await doctorModel.findByIdAndDelete(docId)
        if (!deleted) {
            return res.json({ success: false, message: "Doctor not found" })
        }

        res.json({ success: true, message: "Doctor removed successfully" })
    } catch (error) {
        console.log(error)
        res.json({ success: false, message: error.message })
    }
}

// API to get all registered patients with appointment summaries
const allPatients = async (req, res) => {
    try {
        const [users, appointments] = await Promise.all([
            userModel.find({}).select("-password"),
            appointmentModel.find({})
        ])

        const statsByUser = {}
        for (const appt of appointments) {
            const uid = appt.userId
            if (!statsByUser[uid]) {
                statsByUser[uid] = {
                    totalBookings: 0,
                    upcomingBookings: 0,
                    completedBookings: 0,
                    cancelledBookings: 0,
                    totalSpent: 0,
                    lastBookingDate: 0,
                }
            }

            const s = statsByUser[uid]
            s.totalBookings += 1
            if (appt.cancelled && !appt.isCompleted) {
                s.cancelledBookings += 1
            } else if (appt.isCompleted) {
                s.completedBookings += 1
            } else {
                s.upcomingBookings += 1
            }

            if ((appt.payment || appt.isCompleted) && !appt.cancelled) {
                s.totalSpent += Number(appt.amount || 0)
            }

            if (Number(appt.date || 0) > s.lastBookingDate) {
                s.lastBookingDate = Number(appt.date || 0)
            }
        }

        const patients = users.map((u) => {
            const obj = u.toObject()
            return {
                ...obj,
                stats: statsByUser[String(u._id)] || {
                    totalBookings: 0,
                    upcomingBookings: 0,
                    completedBookings: 0,
                    cancelledBookings: 0,
                    totalSpent: 0,
                    lastBookingDate: 0,
                }
            }
        }).reverse()

        res.json({ success: true, patients })
    } catch (error) {
        console.log(error)
        res.json({ success: false, message: error.message })
    }
}

// API to mark a paid cancelled appointment as refunded
const markAppointmentRefunded = async (req, res) => {
    try {
        const { appointmentId } = req.body
        const appointmentData = await appointmentModel.findById(appointmentId)

        if (!appointmentData) {
            return res.json({ success: false, message: "Appointment not found" })
        }

        if (!appointmentData.cancelled || !appointmentData.payment) {
            return res.json({ success: false, message: "Only paid cancelled appointments can be marked refunded" })
        }

        if (appointmentData.refunded) {
            return res.json({ success: false, message: "Appointment is already marked as refunded" })
        }

        await appointmentModel.findByIdAndUpdate(appointmentId, {
            refunded: true,
            refundedAt: Date.now()
        })

        res.json({ success: true, message: "Marked as refunded" })
    } catch (error) {
        console.log(error)
        res.json({ success: false, message: error.message })
    }
}

// API to get dashboard data for admin panel
const adminDashboard = async (req, res) => {

    try {

        const doctors = await doctorModel.find({})
        const users = await userModel.find({})
        const appointments = await appointmentModel.find({})

        let earnings = 0
        appointments.forEach((item) => {
            if (item.isCompleted || item.payment) {
                earnings += item.amount
            }
        })

        const latestRaw = [...appointments].reverse().slice(0, 5)
        const latestAppointments = await enrichAppointmentsWithLatestMedia(latestRaw)

        const dashData = {
            doctors: doctors.length,
            appointments: appointments.length,
            patients: users.length,
            earnings,
            latestAppointments
        }

        res.json({success: true, dashData})
        
    } catch (error) {
        console.log(error)
        res.json({success: false, message: error.message})
    }
}

export {
    addDoctor,
    loginAdmin,
    allDoctors,
    updateDoctor,
    deleteDoctor,
    allPatients,
    appointmentsAdmin,
    appointmentCancel,
    markAppointmentRefunded,
    adminDashboard
}