import { useState } from 'react'
import { createContext } from 'react'
import axios from 'axios'
import {toast} from 'react-toastify'

export const DoctorContext = createContext()

const DoctorContextProvider = ({ children }) => {

    const backendUrl = import.meta.env.VITE_BACKEND_URL

    const [dToken, setDToken] = useState(localStorage.getItem('dToken') ? localStorage.getItem('dToken') : '')
    const [appointments, setAppointments] = useState([])
    const [dashData, setDashData] = useState(false)
    const [profileData, setProfileData] = useState(false)

    const getAppointments = async () => {
        try {

            const {data} = await axios.get(backendUrl + '/api/doctor/appointments', {headers:{dToken}})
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

    const updateAppointmentStatus = async (endpoint, appointmentId) => {
        try {
            const { data } = await axios.post(
                backendUrl + endpoint,
                { appointmentId },
                { headers: { dToken } }
            )

            if (data.success) {
                toast.success(data.message)
                await Promise.all([getAppointments(), getDashData()])
            } else {
                toast.error(data.message)
            }
        } catch (error) {
            console.log(error)
            toast.error(error.message)
        }
    }

    const completeAppointment = (appointmentId) =>
        updateAppointmentStatus('/api/doctor/complete-appointment', appointmentId)

    const cancelAppointment = (appointmentId) =>
        updateAppointmentStatus('/api/doctor/cancel-appointment', appointmentId)

    const savePrescription = async ({ appointmentId, notes, medications, followUpDate, markCompleted }) => {
        try {
            const { data } = await axios.post(
                backendUrl + '/api/doctor/save-prescription',
                { appointmentId, notes, medications, followUpDate, markCompleted },
                { headers: { dToken } }
            )

            if (data.success) {
                toast.success(data.message)
                await Promise.all([getAppointments(), getDashData()])
                return true
            } else {
                toast.error(data.message)
                return false
            }
        } catch (error) {
            console.log(error)
            toast.error(error.message)
            return false
        }
    }

    const getDashData = async () => {

        try {

            const {data} = await axios.get(backendUrl + '/api/doctor/dashboard', {headers: {dToken}})
            if (data.success) {
                setDashData(data.dashData)
                console.log(data.dashData)
            } else {
                toast.error(data.message)
            }
            
        } catch (error) {
            console.log(error)
            toast.error(error.message)
        }
    }

    const getProfileData = async () => {

        try {

            const {data} = await axios.get(backendUrl + '/api/doctor/profile', {headers: {dToken}})
            if (data.success) {
                setProfileData(data.profileData)
                console.log(data.profileData)
            }
            
        } catch (error) {
            console.log(error)
            toast.error(error.message)
        }
    }

    const value = {
        dToken, setDToken,
        backendUrl,
        appointments, setAppointments,
        getAppointments,
        completeAppointment, cancelAppointment,
        savePrescription,
        dashData, setDashData, getDashData,
        profileData, setProfileData,
        getProfileData
    }

    return (
        <DoctorContext.Provider value={value}>
            {children}
        </DoctorContext.Provider>
    )
}

export default DoctorContextProvider
