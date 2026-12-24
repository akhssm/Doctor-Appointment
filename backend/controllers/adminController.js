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
        const { email, password } = req.body;

        if (email === process.env.ADMIN_EMAIL && password === process.env.ADMIN_PASSWORD) {
            const token = jwt.sign(email+password, process.env.JWT_SECRET_KEY);
            res.json({ success: true, message: "Admin login successful", token });

        } else {
            res.json({ success: false, message: "Invalid email or password" });
        }

    } catch (error) {
        console.log(error)
        res.json({ success: false, message: "Error adding doctor" });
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

export { addDoctor, loginAdmin, allDoctors, appointmentsAdmin, appointmentCancel, adminDashboard }