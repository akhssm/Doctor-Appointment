import React, { useContext } from 'react'
import { AdminContext } from '../context/AdminContext'
import { NavLink } from 'react-router-dom'
import { assets } from '../assets/assets'
import { DoctorContext } from '../context/DoctorContext'

const Sidebar = () => {
  const { aToken } = useContext(AdminContext)
  const { dToken } = useContext(DoctorContext)

  const navLinkClass = ({ isActive }) =>
    `shrink-0 md:w-full flex items-center gap-2.5 px-3.5 md:px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
      isActive
        ? 'bg-primary text-white shadow-xs'
        : 'text-gray-600 hover:bg-[#F2F3FF] hover:text-primary'
    }`

  const iconClass = (isActive) =>
    `w-4 h-4 shrink-0 transition-all ${isActive ? 'brightness-0 invert' : ''}`

  return (
    <aside className='w-full md:w-60 shrink-0 bg-white border-b md:border-b-0 md:border-r border-indigo-100 p-3 md:p-4'>
      {aToken && (
        <ul className='flex md:flex-col gap-1.5 overflow-x-auto'>
          <NavLink className={navLinkClass} to='/admin-dashboard'>
            {({ isActive }) => (
              <>
                <img className={iconClass(isActive)} src={assets.home_icon} alt="" />
                <span className='whitespace-nowrap'>Dashboard</span>
              </>
            )}
          </NavLink>

          <NavLink className={navLinkClass} to='/all-appointments'>
            {({ isActive }) => (
              <>
                <img className={iconClass(isActive)} src={assets.appointment_icon} alt="" />
                <span className='whitespace-nowrap'>Appointments</span>
              </>
            )}
          </NavLink>

          <NavLink className={navLinkClass} to='/add-doctor'>
            {({ isActive }) => (
              <>
                <img className={iconClass(isActive)} src={assets.add_icon} alt="" />
                <span className='whitespace-nowrap'>Add Doctor</span>
              </>
            )}
          </NavLink>

          <NavLink className={navLinkClass} to='/doctors-list'>
            {({ isActive }) => (
              <>
                <img className={iconClass(isActive)} src={assets.doctor_icon} alt="" />
                <span className='whitespace-nowrap'>Doctors List</span>
              </>
            )}
          </NavLink>

          <NavLink className={navLinkClass} to='/patients-list'>
            {({ isActive }) => (
              <>
                <img className={iconClass(isActive)} src={assets.people_icon} alt="" />
                <span className='whitespace-nowrap'>Patients</span>
              </>
            )}
          </NavLink>
        </ul>
      )}

      {dToken && (
        <ul className='flex md:flex-col gap-1.5 overflow-x-auto'>
          <NavLink className={navLinkClass} to='/doctor-dashboard'>
            {({ isActive }) => (
              <>
                <img className={iconClass(isActive)} src={assets.home_icon} alt="" />
                <span className='whitespace-nowrap'>Dashboard</span>
              </>
            )}
          </NavLink>

          <NavLink className={navLinkClass} to='/doctor-appointments'>
            {({ isActive }) => (
              <>
                <img className={iconClass(isActive)} src={assets.appointment_icon} alt="" />
                <span className='whitespace-nowrap'>Appointments</span>
              </>
            )}
          </NavLink>

          <NavLink className={navLinkClass} to='/doctor-profile'>
            {({ isActive }) => (
              <>
                <img className={iconClass(isActive)} src={assets.people_icon} alt="" />
                <span className='whitespace-nowrap'>Profile</span>
              </>
            )}
          </NavLink>
        </ul>
      )}
    </aside>
  )
}

export default Sidebar
