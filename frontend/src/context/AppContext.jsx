import { createContext, useEffect, useState } from "react";
import axios from 'axios'
import { toast } from "react-toastify";

export const AppContext = createContext()

const AppContextProvider = (props) => {

    const currencySymbol = '$'
    const backendurl = import.meta.env.VITE_BACKEND_URL

    const getStoredToken = () => {
        const storedToken = localStorage.getItem('token')
        if (!storedToken || storedToken === 'false' || storedToken === 'null' || storedToken === 'undefined') {
            localStorage.removeItem('token')
            return false
        }
        return storedToken
    }

    const [doctors, setDoctors] = useState([])
    const [token, setToken] = useState(getStoredToken)
    const [userData, setUserData] = useState(false)
    const [isCheckingAuth, setIsCheckingAuth] = useState(() => Boolean(getStoredToken()))

    const clearInvalidSession = () => {
        localStorage.removeItem('token')
        setToken(false)
        setUserData(false)
    }

    const getDoctorsData = async () => {
        try {

            const {data} = await axios.get(backendurl + '/api/doctor/list')
            if (data.success) {
                setDoctors(data.doctors)
            } else {
                toast.error(data.message)
            }
        } catch (error) {
            console.log(error)
            toast.error(error.message)
        }
    }

    const loadUserProfileData = async () => {
        try {

            const {data} = await axios.get(backendurl + '/api/user/get-profile', {headers:{token}})
            if (data.success && data.userData) {
                setUserData(data.userData)
            } else {
                clearInvalidSession()
                toast.error(data.message || 'Session expired. Please log in again.')
            }
            
        } catch (error) {
            console.log(error)
            toast.error(error.message)
        } finally {
            setIsCheckingAuth(false)
        }
    }

    const favoriteDoctors = Array.isArray(userData?.favoriteDoctors) ? userData.favoriteDoctors : []

    const toggleFavoriteDoctor = async (docId) => {
        if (!token) {
            toast.warn('Login to save favorite doctors')
            return
        }

        const prevFavorites = favoriteDoctors
        const exists = prevFavorites.includes(docId)
        const optimistic = exists
            ? prevFavorites.filter((id) => id !== docId)
            : [...prevFavorites, docId]

        setUserData((prev) => (prev ? { ...prev, favoriteDoctors: optimistic } : prev))

        try {
            const { data } = await axios.post(
                backendurl + '/api/user/toggle-favorite',
                { docId },
                { headers: { token } }
            )
            if (data.success) {
                setUserData((prev) => (prev ? { ...prev, favoriteDoctors: data.favoriteDoctors } : prev))
                toast.success(data.message)
            } else {
                setUserData((prev) => (prev ? { ...prev, favoriteDoctors: prevFavorites } : prev))
                toast.error(data.message)
            }
        } catch (error) {
            setUserData((prev) => (prev ? { ...prev, favoriteDoctors: prevFavorites } : prev))
            toast.error(error.message)
        }
    }

    const value = {
        doctors, getDoctorsData,
        currencySymbol, 
        token, setToken,
        backendurl,
        userData, setUserData,
        loadUserProfileData,
        favoriteDoctors,
        toggleFavoriteDoctor,
        isCheckingAuth
    }

    useEffect(() => {
        getDoctorsData()
    }, [])

    useEffect(() => {
        if (token) {
            loadUserProfileData()
        } else {
            setUserData(false)
            setIsCheckingAuth(false)
        }
    }, [token])

    return (
        <AppContext.Provider value={value}>
            {props.children}
        </AppContext.Provider>
    )
}

export default AppContextProvider