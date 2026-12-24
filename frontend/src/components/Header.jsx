import React from 'react'
import { assets } from '../assets/assets'
import { useNavigate } from 'react-router-dom'

const Header = () => {
  const navigate = useNavigate()

  return (
    <div className='relative overflow-hidden flex flex-col md:flex-row bg-gradient-to-br from-primary via-[#5664f5] to-[#4350d8] rounded-3xl px-6 md:px-12 lg:px-16 shadow-xl shadow-primary/15'>
      <div className='absolute -left-12 -top-12 w-56 h-56 rounded-full bg-white/10 pointer-events-none' />
      <div className='absolute right-10 -bottom-16 w-64 h-64 rounded-full bg-white/10 pointer-events-none' />

      {/* ------ Left Side ------ */}
      <div className='relative z-10 md:w-1/2 flex flex-col items-start justify-center gap-5 py-10 md:py-16 lg:py-20'>
        <span className='inline-flex items-center gap-2 text-xs font-medium px-3.5 py-1.5 rounded-full bg-white/15 text-white'>
          <span className='w-2 h-2 rounded-full bg-emerald-300' />
          100+ Verified Specialists Online
        </span>

        <h1 className='text-3xl md:text-4xl lg:text-5xl text-white font-semibold leading-tight'>
          Book Appointment <br /> With Trusted Doctors
        </h1>

        <div className='flex flex-col sm:flex-row sm:items-center gap-3 text-indigo-50 text-sm font-light'>
          <img className='w-28 shrink-0' src={assets.group_profiles} alt="Trusted doctors" />
          <p className='leading-relaxed'>
            Simply browse through our extensive list of trusted doctors,{' '}
            <br className='hidden lg:block' /> schedule your appointment hassle-free.
          </p>
        </div>

        <div className='flex flex-wrap items-center gap-3 pt-1'>
          <a
            href="#speciality"
            className='inline-flex items-center gap-2.5 bg-white px-7 py-3 rounded-full text-gray-800 text-sm font-medium shadow-sm hover:scale-103 transition-transform duration-300'
          >
            Book appointment <img className='w-3' src={assets.arrow_icon} alt="" />
          </a>
          <button
            type='button'
            onClick={() => { navigate('/doctors'); scrollTo(0, 0) }}
            className='inline-flex items-center gap-2 bg-white/15 hover:bg-white/25 text-white border border-white/25 px-6 py-3 rounded-full text-sm font-medium transition-colors cursor-pointer'
          >
            Explore Doctors
          </button>
        </div>
      </div>

      {/* ------ Right Side (Doctors Image) ------ */}
      <div className='relative z-10 md:w-1/2 flex items-end justify-center md:justify-end pt-2 md:pt-8'>
        <img
          className='w-full max-w-md lg:max-w-lg h-auto object-contain rounded-lg'
          src={assets.header_img}
          alt="MediCura trusted doctors"
        />
      </div>
    </div>
  )
}

export default Header
