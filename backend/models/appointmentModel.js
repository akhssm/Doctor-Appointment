import mongoose from "mongoose";

const appointmentSchema = new mongoose.Schema({
    userId: { type: String, required: true },
    docId: { type: String, required: true },
    slotDate: { type: String, required: true },
    slotTime: { type: String, required: true },
    userData: { type: Object, required: true },
    docData: { type: Object, required: true },
    amount: { type: Number, required: true },
    date: { type: Number, required: true },
    cancelled: { type: Boolean, default: false },
    payment: { type: Boolean, default: false },
    isCompleted: { type: Boolean, default: false },
    visitType: { type: String, default: "In-Clinic" },
    symptoms: { type: String, default: "" },
    prescription: { type: Object, default: null },
    rating: { type: Number, default: null },
    reviewComment: { type: String, default: "" },
    refunded: { type: Boolean, default: false },
    refundedAt: { type: Number, default: null },
    stripeSessionId: { type: String, default: "" }
})

const appointmentModel = mongoose.models.appointment || mongoose.model('appointments', appointmentSchema)
export default appointmentModel