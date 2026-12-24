import React from 'react'
import { assets } from '../assets/assets'
import { useNavigate } from 'react-router-dom'

const Banner = () => {

    const navigate = useNavigate()

  return (
    <div className='relative overflow-hidden flex bg-gradient-to-r from-primary via-[#5664f5] to-[#4350d8] rounded-3xl px-6 sm:px-10 md:px-14 lg:px-16 my-10 sm:my-14 shadow-xl shadow-primary/15'>
        <div className='absolute -left-10 -bottom-14 w-56 h-56 rounded-full bg-white/10 pointer-events-none' />

        {/* --------- Left Side -------- */}
        <div className='relative z-10 flex-1 py-10 sm:py-12 md:py-16 lg:py-20'>
            <p className='text-xs font-semibold uppercase tracking-wider text-indigo-100 mb-3'>Ready to schedule?</p>
            <div className='text-2xl sm:text-3xl lg:text-5xl font-semibold text-white leading-tight'>
                <p>Book Appointment</p>
                <p className='mt-2'>With 100+ Trusted Doctors</p>
            </div>
            <div className='flex flex-wrap items-center gap-3 mt-7'>
              <button
                onClick={() => { navigate('/doctors'); scrollTo(0, 0) }}
                className='bg-white text-sm sm:text-base text-primary font-medium px-8 py-3 rounded-full shadow-sm hover:scale-103 transition-transform cursor-pointer'
              >
                Explore All Doctors →
              </button>
              <button
                onClick={() => { navigate('/my-appointments'); scrollTo(0, 0) }}
                className='bg-white/15 hover:bg-white/25 text-white border border-white/25 text-sm sm:text-base font-medium px-7 py-3 rounded-full transition-colors cursor-pointer'
              >
                My Appointments
              </button>
            </div>
        </div>

        {/* --------- Right Side -------- */}
        <div className='hidden md:block md:w-1/2 lg:w-[370px] relative'>
            <img className='w-full absolute bottom-0 right-0 max-w-md' src={assets.appointment_img} alt="Doctor appointment" />
        </div>
    </div>
  )
}

export default Banner
