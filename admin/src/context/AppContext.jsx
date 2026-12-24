import { createContext } from 'react'

export const AppContext = createContext()

const AppContextProvider = ({ children }) => {

  const currency = '$'

  const calculateAge = (dob) => {
    if (!dob || dob === 'Not Selected') return '—'
    const birthDate = new Date(dob)
    if (Number.isNaN(birthDate.getTime())) return '—'

    const today = new Date()
    let age = today.getFullYear() - birthDate.getFullYear()
    const monthDiff = today.getMonth() - birthDate.getMonth()
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--
    }
    return age >= 0 ? age : '—'
  }

  const months = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

  const slotDateFormat = (slotDate = '') => {
    const dateArray = String(slotDate).split('_')
    if (dateArray.length < 3) return slotDate
    return `${dateArray[0]} ${months[Number(dateArray[1])] || dateArray[1]} ${dateArray[2]}`
  }

  const value = {
    calculateAge, slotDateFormat, currency
  }

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  )
}

export default AppContextProvider
