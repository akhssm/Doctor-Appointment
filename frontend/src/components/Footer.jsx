import React from 'react'
import { assets } from '../assets/assets'
import { Link } from 'react-router-dom'

const Footer = () => {
  return (
    <footer className='w-full bg-gradient-to-br from-[#4D5BE8] to-[#3B47C4] text-white mt-8'>
      <div className='w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 px-6 sm:px-8 lg:px-10 pt-7 pb-5 text-sm'>
        {/* ----- Section 1: Brand ----- */}
        <div className='space-y-3'>
          <div className='inline-flex items-center bg-white/95 px-3.5 py-2 rounded-xl shadow-xs'>
            <img className='w-36' src={assets.logo} alt="MediCura" />
          </div>
          <p className='text-indigo-100 leading-6 max-w-xs'>
            MediCura is committed to providing compassionate, high-quality healthcare with experienced doctors and patient-centered care.
          </p>
        </div>

        {/* ----- Section 2: Company ----- */}
        <div className='space-y-3'>
          <p className='text-xs font-bold uppercase tracking-wider text-white'>Company</p>
          <ul className='flex flex-col gap-2 text-indigo-100'>
            <li><Link onClick={() => scrollTo(0, 0)} className='hover:text-white transition-colors' to='/'>Home</Link></li>
            <li><Link onClick={() => scrollTo(0, 0)} className='hover:text-white transition-colors' to='/doctors'>All Doctors</Link></li>
            <li><Link onClick={() => scrollTo(0, 0)} className='hover:text-white transition-colors' to='/about'>About Us</Link></li>
            <li><Link onClick={() => scrollTo(0, 0)} className='hover:text-white transition-colors' to='/contact'>Contact Us</Link></li>
          </ul>
        </div>

        {/* ----- Section 3: Patient Care ----- */}
        <div className='space-y-3'>
          <p className='text-xs font-bold uppercase tracking-wider text-white'>Patient Care</p>
          <ul className='flex flex-col gap-2 text-indigo-100'>
            <li><Link onClick={() => scrollTo(0, 0)} className='hover:text-white transition-colors' to='/my-appointments'>My Appointments</Link></li>
            <li><Link onClick={() => scrollTo(0, 0)} className='hover:text-white transition-colors' to='/my-profile'>My Profile</Link></li>
            <li><Link onClick={() => scrollTo(0, 0)} className='hover:text-white transition-colors' to='/doctors/General physician'>General Physician</Link></li>
            <li><Link onClick={() => scrollTo(0, 0)} className='hover:text-white transition-colors' to='/doctors/Dermatologist'>Dermatologist</Link></li>
          </ul>
        </div>

        {/* ----- Section 4: Get in Touch ----- */}
        <div className='space-y-3'>
          <p className='text-xs font-bold uppercase tracking-wider text-white'>Get in Touch</p>
          <ul className='flex flex-col gap-2 text-indigo-100'>
            <li className='font-medium text-white'>+91 9876543210</li>
            <li className='font-medium text-white'>medicura@gmail.com</li>
            <li>Mon – Sat · 8:00 AM – 8:00 PM</li>
          </ul>
        </div>
      </div>

      {/* -------- Copyright Bar Inside Footer -------- */}
      <div className='w-full border-t border-white/15 px-6 sm:px-8 lg:px-10 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-indigo-100'>
        <p>Copyright 2026 © MediCura. All Rights Reserved.</p>
        <p>Trusted Online Doctor Appointment Booking</p>
      </div>
    </footer>
  )
}

export default Footer
