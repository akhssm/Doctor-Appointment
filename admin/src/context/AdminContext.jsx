import { createContext, useState } from 'react'
import axios from 'axios'
import { toast } from 'react-toastify'

export const AdminContext = createContext()

const AdminContextProvider = ({ children }) => {

    const [aToken, setAToken] = useState(localStorage.getItem('aToken') ? localStorage.getItem('aToken') : '')
    const [doctors, setDoctors] = useState([])
    const [patients, setPatients] = useState([])
    const [appointments, setAppointments] = useState([])
    const [dashData, setDashData] = useState(false)

    const backendUrl = import.meta.env.VITE_BACKEND_URL

    const getAllDoctors = async () => {

        try {

            const {data} = await axios.post(backendUrl + '/api/admin/all-doctors', {}, {headers: { aToken: aToken }})

            if(data.success){   
                setDoctors(data.doctors)
                console.log(data.doctors)
            } else {
                toast.error(data.message)
            }

        } catch (error) {
            toast.error("Error fetching doctors")
        }
    
    }

    const changeAvailability = async (docId) => {
        try {

            const { data } = await axios.post(backendUrl + '/api/admin/change-availability', { docId }, {headers: { aToken: aToken }})
            if (data.success) {
                toast.success(data.message)
                getAllDoctors()
            } else {
                toast.error(data.message)
            }
            
        } catch (error) {
            toast.error("Error changing availability")
        }

    }

    const getAllAppointments = async () => {

        try {

            const { data } = await axios.get(backendUrl + '/api/admin/appointments', {headers:{ aToken }})

            if (data.success) {
                setAppointments(data.appointments)
                console.log(data.appointments)
            } else {
                toast.error(data.message)
            }
            
        } catch (error) {
            console.log(error)
            toast.error(error.message)
        }

    }

    const cancelAppointment = async (appointmentId) => {

        try {

            const {data} = await axios.post(backendUrl + '/api/admin/cancel-appointment', {appointmentId}, {headers: {aToken}})

            if (data.success) {
                toast.success(data.message)
                await Promise.all([getAllAppointments(), getDashData()])
            } else {
                toast.error(data.message)
            }
            
        } catch (error) {
            console.log(error)
            toast.error(error.message)
        }

    }

    const getDashData = async () => {

        try {

            const {data} = await axios.get(backendUrl + '/api/admin/dashboard', {headers:{aToken}})

            if (data.success) {
                const dash = data.dashData
                if (dash.earnings === undefined) {
                    const apptRes = await axios.get(backendUrl + '/api/admin/appointments', {headers:{aToken}})
                    dash.earnings = apptRes.data.success
                        ? apptRes.data.appointments.reduce(
                            (sum, item) => sum + (item.isCompleted || item.payment ? item.amount : 0),
                            0
                        )
                        : 0
                }
                setDashData(dash)
                console.log(dash)
            } else {
                toast.error(data.message)
            }
            
        } catch (error) {
            console.log(error)
            toast.error(error.message)
        }
    }
 
    const updateDoctor = async (formData) => {
        try {
            const { data } = await axios.post(
                backendUrl + '/api/admin/update-doctor',
                formData,
                { headers: { aToken } }
            )
            if (data.success) {
                toast.success(data.message)
                await Promise.all([getAllDoctors(), getAllAppointments(), getDashData()])
                return true
            } else {
                toast.error(data.message)
                return false
            }
        } catch (error) {
            toast.error(error.message)
            return false
        }
    }

    const deleteDoctor = async (docId) => {
        try {
            const { data } = await axios.post(
                backendUrl + '/api/admin/delete-doctor',
                { docId },
                { headers: { aToken } }
            )
            if (data.success) {
                toast.success(data.message)
                await Promise.all([getAllDoctors(), getDashData()])
                return true
            } else {
                toast.error(data.message)
                return false
            }
        } catch (error) {
            toast.error(error.message)
            return false
        }
    }

    const getAllPatients = async () => {
        try {
            const { data } = await axios.get(backendUrl + '/api/admin/patients', { headers: { aToken } })
            if (data.success) {
                setPatients(data.patients)
            } else {
                toast.error(data.message)
            }
        } catch (error) {
            toast.error(error.message)
        }
    }

    const markAppointmentRefunded = async (appointmentId) => {
        try {
            const { data } = await axios.post(
                backendUrl + '/api/admin/refund-appointment',
                { appointmentId },
                { headers: { aToken } }
            )
            if (data.success) {
                toast.success(data.message)
                await Promise.all([getAllAppointments(), getDashData()])
            } else {
                toast.error(data.message)
            }
        } catch (error) {
            toast.error(error.message)
        }
    }

    const value = {
        aToken, setAToken, 
        backendUrl, doctors,
        getAllDoctors, changeAvailability,
        updateDoctor, deleteDoctor,
        patients, getAllPatients,
        appointments, setAppointments,
        getAllAppointments,
        cancelAppointment, markAppointmentRefunded,
        dashData, getDashData
    }

    return (
        <AdminContext.Provider value={value}>
            {children}
        </AdminContext.Provider>
    )
}

export default AdminContextProvider
