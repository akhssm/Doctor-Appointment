import React, { useContext, useEffect, useRef, useState } from 'react'
import { assets } from '../assets/assets'
import { NavLink, useNavigate } from 'react-router-dom'
import { AppContext } from '../context/AppContext'

const NavBar = () => {

  const navigate = useNavigate()
  const { token, setToken, userData } = useContext(AppContext)

  const [showMenu, setShowMenu] = useState(false)
  const [showProfileMenu, setShowProfileMenu] = useState(false)
  const profileRef = useRef(null)

  const logout = () => {
    setShowProfileMenu(false)
    setShowMenu(false)
    setToken(false)
    localStorage.removeItem('token')
    navigate('/')
  }

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setShowProfileMenu(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const navLinkClass = ({ isActive }) =>
    `flex items-center justify-center py-2 px-3 rounded-full text-xs font-semibold tracking-wide transition-all whitespace-nowrap ${
      isActive
        ? 'bg-primary text-white shadow-xs'
        : 'text-slate-700 hover:text-primary hover:bg-[#EEF2FF]'
    }`

  return (
    <header className='w-full bg-[#F8FAFF] border-b border-indigo-100 sticky top-0 z-30 shadow-xs'>
      <nav className='w-full grid grid-cols-2 md:grid-cols-[1fr_2fr_1fr] items-center'>
        {/* Section 1: Left Brand Logo */}
        <div className='px-4 sm:px-8 lg:px-10 py-3.5 flex items-center justify-start'>
          <img
            onClick={() => navigate('/')}
            className='w-36 sm:w-44 cursor-pointer'
            src={assets.logo}
            alt="MediCura"
          />
        </div>

        {/* Section 2: Center Evenly Spaced Navigation */}
        <ul className='hidden md:grid grid-cols-4 items-center gap-2 px-6 lg:px-10 py-2.5'>
          <NavLink to='/' className={navLinkClass}>
            <li>HOME</li>
          </NavLink>
          <NavLink to='/doctors' className={navLinkClass}>
            <li>ALL DOCTORS</li>
          </NavLink>
          <NavLink to='/about' className={navLinkClass}>
            <li>ABOUT</li>
          </NavLink>
          <NavLink to='/contact' className={navLinkClass}>
            <li>CONTACT</li>
          </NavLink>
        </ul>

        {/* Section 3: Right Profile Pill (No arrow mark) */}
        <div className='px-4 sm:px-8 lg:px-10 py-3.5 flex items-center justify-end gap-3'>
          {token && userData ? (
            <div ref={profileRef} className='relative'>
              <button
                type='button'
                onClick={() => setShowProfileMenu((prev) => !prev)}
                aria-expanded={showProfileMenu}
                aria-label="Account menu"
                className='flex items-center gap-2.5 bg-[#EEF2FF] hover:bg-[#E2E8FF] border border-indigo-100 p-1 sm:pr-3.5 rounded-full transition-colors cursor-pointer'
              >
                <img
                  className='w-8 h-8 object-cover rounded-full'
                  src={userData.image}
                  alt={userData.name || 'Profile'}
                />
                <span className='hidden sm:inline text-xs font-semibold text-gray-700'>
                  {userData.name?.split(' ')[0]}
                </span>
              </button>

              {showProfileMenu && (
                <div className='absolute right-0 top-12 w-52 bg-white border border-indigo-100 rounded-2xl shadow-xl shadow-indigo-500/10 p-2 z-40'>
                  <div className='px-3 py-2 border-b border-indigo-50 mb-1'>
                    <p className='text-xs font-semibold text-gray-900 truncate'>{userData.name}</p>
                    <p className='text-xs text-gray-400 truncate'>{userData.email}</p>
                  </div>
                  <button
                    type='button'
                    onClick={() => { setShowProfileMenu(false); navigate('/my-profile') }}
                    className='w-full text-left px-3 py-2 rounded-xl text-xs font-medium text-gray-700 hover:bg-[#F2F3FF] hover:text-primary transition-colors cursor-pointer'
                  >
                    My Profile
                  </button>
                  <button
                    type='button'
                    onClick={() => { setShowProfileMenu(false); navigate('/my-appointments') }}
                    className='w-full text-left px-3 py-2 rounded-xl text-xs font-medium text-gray-700 hover:bg-[#F2F3FF] hover:text-primary transition-colors cursor-pointer'
                  >
                    My Appointments
                  </button>
                  <hr className='my-1 border-indigo-50' />
                  <button
                    type='button'
                    onClick={logout}
                    className='w-full text-left px-3 py-2 rounded-xl text-xs font-medium text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer'
                  >
                    Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              type='button'
              onClick={() => navigate('/login')}
              className='bg-primary text-white px-7 py-2.5 rounded-full text-xs font-medium hidden md:block cursor-pointer hover:opacity-95 transition-opacity'
            >
              Create Account
            </button>
          )}

          <img
            onClick={() => setShowMenu(true)}
            className='w-6 md:hidden cursor-pointer'
            src={assets.menu_icon}
            alt="Menu"
          />
        </div>
      </nav>

      {/* -------- Mobile Menu -------- */}
      <div className={`${showMenu ? 'fixed inset-0 w-full' : 'h-0 w-0'} md:hidden z-40 overflow-hidden bg-white transition-all`}>
        <div className='flex items-center justify-between px-5 py-6 border-b border-indigo-100'>
          <img className='w-36' src={assets.logo} alt="MediCura" />
          <img className='w-7 cursor-pointer' onClick={() => setShowMenu(false)} src={assets.cross_icon} alt="Close" />
        </div>
        <ul className='flex flex-col items-center gap-3 mt-6 px-5 text-base font-medium'>
          <NavLink onClick={() => setShowMenu(false)} to='/'><p className='px-5 py-2 rounded-full inline-block'>HOME</p></NavLink>
          <NavLink onClick={() => setShowMenu(false)} to='/doctors'><p className='px-5 py-2 rounded-full inline-block'>ALL DOCTORS</p></NavLink>
          <NavLink onClick={() => setShowMenu(false)} to='/about'><p className='px-5 py-2 rounded-full inline-block'>ABOUT</p></NavLink>
          <NavLink onClick={() => setShowMenu(false)} to='/contact'><p className='px-5 py-2 rounded-full inline-block'>CONTACT</p></NavLink>
          {token && userData ? (
            <>
              <NavLink onClick={() => setShowMenu(false)} to='/my-profile'><p className='px-5 py-2 rounded-full inline-block'>MY PROFILE</p></NavLink>
              <NavLink onClick={() => setShowMenu(false)} to='/my-appointments'><p className='px-5 py-2 rounded-full inline-block'>MY APPOINTMENTS</p></NavLink>
              <button
                type='button'
                onClick={logout}
                className='mt-3 border border-rose-200 text-rose-600 px-8 py-2.5 rounded-full text-sm font-medium cursor-pointer'
              >
                Logout
              </button>
            </>
          ) : (
            <button
              type='button'
              onClick={() => { navigate('/login'); setShowMenu(false) }}
              className='mt-3 bg-primary text-white px-8 py-2.5 rounded-full text-sm font-medium cursor-pointer'
            >
              Create Account
            </button>
          )}
        </ul>
      </div>
    </header>
  )
}

export default NavBar
