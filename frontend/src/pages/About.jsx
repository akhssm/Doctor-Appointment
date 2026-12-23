import React, { useContext } from 'react'
import { useNavigate } from 'react-router-dom'
import { assets, specialityData } from '../assets/assets'
import { AppContext } from '../context/AppContext'

const About = () => {
  const navigate = useNavigate()
  const { doctors } = useContext(AppContext)

  const stats = [
    { value: String(specialityData.length), label: 'Medical Specializations' },
    { value: `${doctors.length || 48}+`, label: 'Verified Doctors' },
    { value: '4.9★', label: 'Patient Satisfaction' },
    { value: '24/7', label: 'Online Slot Booking' },
  ]

  const pillars = [
    {
      title: 'Efficiency',
      desc: 'Streamlined appointment scheduling that fits effortlessly into your busy lifestyle with instant confirmations.',
      icon: (
        <svg className='w-5 h-5' fill='none' stroke='currentColor' strokeWidth='2' viewBox='0 0 24 24'>
          <path strokeLinecap='round' strokeLinejoin='round' d='M13 10V3L4 14h7v7l9-11h-7z' />
        </svg>
      ),
    },
    {
      title: 'Convenience',
      desc: `Direct access to ${doctors.length || 48}+ trusted specialists across ${specialityData.length} medical departments with transparent consultation fees.`,
      icon: (
        <svg className='w-5 h-5' fill='none' stroke='currentColor' strokeWidth='2' viewBox='0 0 24 24'>
          <path strokeLinecap='round' strokeLinejoin='round' d='M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z' />
        </svg>
      ),
    },
    {
      title: 'Personalization',
      desc: 'Tailored specialist discovery, booking history tracking, and seamless profile management in one place.',
      icon: (
        <svg className='w-5 h-5' fill='none' stroke='currentColor' strokeWidth='2' viewBox='0 0 24 24'>
          <path strokeLinecap='round' strokeLinejoin='round' d='M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z' />
        </svg>
      ),
    },
  ]

  return (
    <div className='space-y-8 py-2'>
      {/* -------- Page Header -------- */}
      <div className='text-center space-y-2.5'>
        <span className='inline-block text-xs font-semibold uppercase tracking-wider text-primary bg-white/90 border border-indigo-100 px-3.5 py-1 rounded-full'>
          About MediCura
        </span>
        <h1 className='text-2xl sm:text-3xl font-semibold text-gray-900'>
          Compassionate Care, Powered by Technology
        </h1>
        <p className='text-sm text-gray-600 max-w-xl mx-auto'>
          Bridging the gap between patients and verified medical specialists through effortless digital booking.
        </p>
      </div>

      {/* -------- Story Split Card -------- */}
      <div className='bg-white border border-indigo-100 rounded-3xl p-5 sm:p-8 shadow-xs grid grid-cols-1 md:grid-cols-12 gap-8 items-center'>
        <div className='md:col-span-5'>
          <div className='rounded-2xl overflow-hidden bg-[#F2F3FF] border border-indigo-100'>
            <img
              className='w-full h-full max-h-[380px] object-cover'
              src={assets.about_image}
              alt="MediCura doctors and care team"
            />
          </div>
        </div>

        <div className='md:col-span-7 flex flex-col gap-4 text-sm text-gray-600 leading-relaxed'>
          <p>
            Welcome to <span className='font-semibold text-gray-900'>MediCura</span>, your trusted partner in managing your healthcare needs conveniently and efficiently. We simplify the challenges patients face when scheduling doctor appointments and keeping track of consultations.
          </p>
          <p>
            MediCura is committed to excellence in healthcare technology—continuously enhancing our platform so booking your first visit or managing ongoing consultations feels effortless and reliable.
          </p>

          <div className='rounded-2xl bg-[#F2F3FF] border border-indigo-100 p-4 space-y-1'>
            <p className='text-xs font-bold uppercase tracking-wider text-primary'>Our Vision</p>
            <p className='text-sm text-gray-700'>
              To create a seamless healthcare experience for every patient—making quality medical care accessible whenever you need it.
            </p>
          </div>

          <div className='pt-1'>
            <button
              type='button'
              onClick={() => { navigate('/doctors'); scrollTo(0, 0) }}
              className='px-7 py-2.5 rounded-full bg-primary hover:bg-[#4e5ef0] text-white text-xs sm:text-sm font-medium shadow-xs transition-all cursor-pointer'
            >
              Explore Specialists →
            </button>
          </div>
        </div>
      </div>

      {/* -------- Clinic Stats -------- */}
      <div className='grid grid-cols-2 lg:grid-cols-4 gap-4'>
        {stats.map((stat) => (
          <div
            key={stat.label}
            className='bg-white border border-indigo-100 rounded-2xl p-5 text-center shadow-xs'
          >
            <p className='text-2xl sm:text-3xl font-bold text-primary'>{stat.value}</p>
            <p className='text-xs sm:text-sm font-medium text-gray-600 mt-1'>{stat.label}</p>
          </div>
        ))}
      </div>

      {/* -------- Why Choose MediCura -------- */}
      <div className='space-y-4'>
        <div>
          <p className='text-xs font-semibold uppercase tracking-wider text-primary'>Why Choose Us</p>
          <h2 className='text-xl sm:text-2xl font-semibold text-gray-900 mt-0.5'>
            Designed Around Patient Trust
          </h2>
        </div>

        <div className='grid grid-cols-1 md:grid-cols-3 gap-4'>
          {pillars.map((pillar) => (
            <div
              key={pillar.title}
              className='group bg-white hover:bg-primary border border-indigo-100 rounded-2xl p-6 shadow-xs transition-all duration-300 space-y-3'
            >
              <div className='w-11 h-11 rounded-xl bg-[#F2F3FF] text-primary group-hover:bg-white/20 group-hover:text-white flex items-center justify-center transition-colors'>
                {pillar.icon}
              </div>
              <h3 className='text-base font-semibold text-gray-900 group-hover:text-white transition-colors'>
                {pillar.title}
              </h3>
              <p className='text-sm text-gray-600 group-hover:text-indigo-50 leading-relaxed transition-colors'>
                {pillar.desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default About
