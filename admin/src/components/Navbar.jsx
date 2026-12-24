import React, { useContext } from 'react'
import { assets } from '../assets/assets'
import { AdminContext } from '../context/AdminContext'
import { useNavigate } from 'react-router-dom'
import { DoctorContext } from '../context/DoctorContext'

const Navbar = () => {
  const { aToken, setAToken } = useContext(AdminContext)
  const { dToken, setDToken } = useContext(DoctorContext)

  const navigate = useNavigate()

  const logout = () => {
    navigate('/')
    aToken && setAToken('')
    aToken && localStorage.removeItem('aToken')
    dToken && setDToken('')
    dToken && localStorage.removeItem('dToken')
  }

  return (
    <header className='w-full bg-[#F8FAFF] border-b border-indigo-100 sticky top-0 z-30 shadow-xs px-4 sm:px-8 py-3.5 flex items-center justify-between gap-4'>
      <div className='flex items-center gap-3'>
        <img
          onClick={() => navigate(aToken ? '/admin-dashboard' : '/doctor-dashboard')}
          className='w-32 sm:w-40 cursor-pointer'
          src={assets.admin_logo}
          alt="MediCura"
        />
        <span className='px-3 py-0.5 rounded-full bg-[#F2F3FF] border border-indigo-100 text-primary text-xs font-semibold'>
          {aToken ? 'Admin' : 'Doctor'}
        </span>
      </div>

      <div className='flex items-center gap-2.5'>
        <button
          type='button'
          onClick={logout}
          className='bg-primary hover:bg-[#4e5ef0] text-white text-xs sm:text-sm font-semibold px-6 py-2 rounded-full shadow-xs transition-colors cursor-pointer'
        >
          Logout
        </button>
      </div>
    </header>
  )
}

export default Navbar
