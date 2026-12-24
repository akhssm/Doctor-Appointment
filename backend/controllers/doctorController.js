import doctorModel from "../models/doctorModel.js";
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { v2 as cloudinary } from 'cloudinary'
import appointmentModel from "../models/appointmentModel.js";
import { enrichAppointmentsWithLatestMedia } from "../utils/enrichAppointments.js";

const changeAvailability = async (req, res) => {
    try {

        const {docId} = req.body;

        const docData = await doctorModel.findById(docId);
        await doctorModel.findByIdAndUpdate(docId, { available: !docData.available });
        res.json({ success: true, message: "Availability changed successfully" });  
        
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Error changing availability", error });
    }

}

const doctorList = async (req, res) => {
    try {

        const doctors = await doctorModel.find({}).select(['-password', '-email'])

        res.json({success: true, doctors})
        
    } catch (error) {
        console.log(error)
        res.json({success: false, message:error.message})
    }
}

// API for doctor login
const loginDoctor = async (req, res) => {

    try {

        const { email, password } = req.body
        const doctor = await doctorModel.findOne({email})

        if (!doctor) {
            return res.json({success: false, message: 'Invalid Credentials'})
        }

        const isMatch = await bcrypt.compare(password, doctor.password)

        if (isMatch) {

            const token = jwt.sign({id:doctor._id}, process.env.JWT_SECRET_KEY)

            res.json({success: true, token})
            
        } else {
            res.json({success: false, message: 'Invalid Credentials'})
        }
        
    } catch (error) {
        console.log(error)
        res.json({success: false, message:error.message})
    }
}

// API to get doctor appointments for doctor panel
const appointmentsDoctor = async (req, res) => {
    try {

        const appointments = await appointmentModel.find({ docId: req.docId })
        const enriched = await enrichAppointmentsWithLatestMedia(appointments)

        res.json({success: true, appointments: enriched})
        
    } catch (error) {
        console.log(error)
        res.json({success: false, message:error.message})
    }
}

// API to mark appointment completed for doctor panel
const appointmentComplete = async (req, res) => {
    try {

        const { appointmentId } = req.body
        const docId = req.docId

        const appointmentData = await appointmentModel.findById(appointmentId)

        if (appointmentData && appointmentData.docId === docId) {
            
            await appointmentModel.findByIdAndUpdate(appointmentId, {isCompleted: true})
            return res.json({success: true, message: 'Appointment Completed'})
        } else {
            return res.json({success: false, message: 'Mark Failed'})
        }
        
    } catch (error) {
        console.log(error)
        res.json({success: false, message:error.message})
    }
}

// API to cancel appointment for doctor panel
const appointmentCancel = async (req, res) => {
    try {

        const { appointmentId } = req.body
        const docId = req.docId

        const appointmentData = await appointmentModel.findById(appointmentId)

        if (appointmentData && appointmentData.docId === docId) {
            
            await appointmentModel.findByIdAndUpdate(appointmentId, {cancelled: true})
            return res.json({success: true, message: 'Appointment Cancelled'})

        } else {
            return res.json({success: false, message: 'Cancellation Failed'})
        }
        
    } catch (error) {
        console.log(error)
        res.json({success: false, message:error.message})
    }
}

// API to get dashboard data for doctor panel
const doctorDashboard = async (req, res) => {

    try {

        const docId = req.docId

        const appointments = await appointmentModel.find({docId})

        let earnings = 0

        appointments.map((item)=>{
            if (item.isCompleted || item.payment) {
                earnings += item.amount
            }
        })

        let patients = []

        appointments.map((item)=>{
            if (!patients.includes(item.userId)) {
                patients.push(item.userId)
            }
        })

        const latestAppointments = await enrichAppointmentsWithLatestMedia([...appointments].reverse().slice(0, 5))

        const dashData = {
            earnings,
            appointments: appointments.length,
            patients: patients.length,
            latestAppointments
        }

        res.json({success: true, dashData})
        
    } catch (error) {
        console.log(error)
        res.json({success: false, message:error.message})
    }
}

// API to get doctor profile for Doctor Panel
const doctorProfile = async (req, res) => {

    try {

        const docId = req.docId
        const profileData = await doctorModel.findById(docId).select('-password')

        res.json({success: true, profileData})
        
    } catch (error) {
        console.log(error)
        res.json({success: false, message:error.message})
    }
}

// API to update doctor profile data from Doctor Panel
const updateDoctorProfile = async (req, res) => {

    try {

        const docId = req.docId
        const { fees, address, available, about } = req.body
        const imageFile = req.file

        const parsedAddress = typeof address === 'string' ? JSON.parse(address) : address
        const parsedAvailable = typeof available === 'string' ? available === 'true' : Boolean(available)

        const updateFields = {
            fees: Number(fees),
            address: parsedAddress,
            available: parsedAvailable
        }

        if (typeof about === 'string' && about.trim()) {
            updateFields.about = about.trim()
        }

        if (imageFile) {
            const imageUpload = await cloudinary.uploader.upload(imageFile.path, { resource_type: 'image' })
            updateFields.image = imageUpload.secure_url
        }

        const updatedDoctor = await doctorModel
            .findByIdAndUpdate(docId, updateFields, { new: true })
            .select(['-password', '-slots_booked'])

        if (updatedDoctor) {
            await appointmentModel.updateMany({ docId }, { $set: { docData: updatedDoctor } })
        }

        res.json({success: true, message: 'Profile Updated'})
        
    } catch (error) {
        console.log(error)
        res.json({success: false, message:error.message})
    }
}

export { 
    changeAvailability, 
    doctorList, 
    loginDoctor, 
    appointmentsDoctor, 
    appointmentCancel, 
    appointmentComplete, 
    doctorDashboard,
    doctorProfile,
    updateDoctorProfile
}