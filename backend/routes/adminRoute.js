import express from "express";
import { addDoctor, allDoctors, updateDoctor, deleteDoctor, allPatients, loginAdmin, appointmentsAdmin, appointmentCancel, markAppointmentRefunded, adminDashboard } from "../controllers/adminController.js";
import upload from "../middlewares/multer.js";
import authAdmin from "../middlewares/authAdmin.js";
import { changeAvailability } from "../controllers/doctorController.js";

const adminRouter = express.Router();

adminRouter.post("/add-doctor", authAdmin, upload.single("image"), addDoctor);
adminRouter.post("/login", loginAdmin);
adminRouter.post('/all-doctors', authAdmin, allDoctors);
adminRouter.post('/update-doctor', authAdmin, upload.single("image"), updateDoctor);
adminRouter.post('/delete-doctor', authAdmin, deleteDoctor);
adminRouter.get('/patients', authAdmin, allPatients);
adminRouter.post('/change-availability', authAdmin, changeAvailability);
adminRouter.get('/appointments', authAdmin, appointmentsAdmin)
adminRouter.post('/cancel-appointment', authAdmin, appointmentCancel)
adminRouter.post('/refund-appointment', authAdmin, markAppointmentRefunded)
adminRouter.get('/dashboard', authAdmin, adminDashboard)

export default adminRouter;