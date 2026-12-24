import express from 'express'
import { registerUser, loginUser, getProfile, updateProfile, bookAppointment, listAppointment, cancelAppointment, rescheduleAppointment, toggleFavoriteDoctor, submitDoctorReview, changePassword, stripePayment, verifyStripe } from '../controllers/userController.js'
import authUser from '../middlewares/authUser.js'
import upload from '../middlewares/multer.js'

const userRouter = express.Router()

userRouter.post('/register', registerUser)
userRouter.post('/login', loginUser)

userRouter.get('/get-profile', authUser, getProfile)
userRouter.post('/update-profile', upload.single('image'), authUser, updateProfile)
userRouter.post('/change-password', authUser, changePassword)
userRouter.post('/toggle-favorite', authUser, toggleFavoriteDoctor)
userRouter.post('/book-appointment', authUser, bookAppointment)
userRouter.get('/appointments', authUser, listAppointment)
userRouter.post('/cancel-appointment', authUser, cancelAppointment)
userRouter.post('/reschedule-appointment', authUser, rescheduleAppointment)
userRouter.post('/submit-review', authUser, submitDoctorReview)
userRouter.post('/payment-stripe', authUser, stripePayment)
userRouter.post('/verify-stripe', authUser, verifyStripe)


export default userRouter