import React from 'react'
import { specialityData } from '../assets/assets'
import { Link } from 'react-router-dom'

const SpecialityMenu = () => {
  return (
    <div className='flex flex-col items-center gap-3 py-14 text-gray-800' id='speciality'>
      <span className='text-xs font-semibold uppercase tracking-wider text-primary bg-white/90 border border-indigo-200/80 px-3.5 py-1 rounded-full'>
        Departments
      </span>
      <h2 className='text-2xl sm:text-3xl font-semibold text-gray-900 text-center'>Find by Speciality</h2>
      <p className='max-w-md text-center text-sm text-gray-600'>
        Simply browse through our extensive list of trusted doctors and schedule your appointment hassle-free.
      </p>

      <div className='grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 pt-6 w-full'>
        {specialityData.map((item, index) => (
          <Link
            onClick={() => scrollTo(0, 0)}
            className='group flex flex-col items-center justify-center p-4 rounded-2xl bg-white border border-indigo-100 shadow-xs hover:bg-[#F2F3FF] hover:border-primary/40 hover:-translate-y-1.5 transition-all duration-300 cursor-pointer'
            key={index}
            to={`/doctors/${item.speciality}`}
          >
            <div className='w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-[#F2F3FF] group-hover:bg-white flex items-center justify-center p-2 mb-3 transition-colors'>
              <img className='w-full h-full object-contain' src={item.image} alt={item.speciality} />
            </div>
            <p className='text-xs sm:text-sm font-medium text-gray-700 group-hover:text-primary text-center transition-colors'>
              {item.speciality}
            </p>
          </Link>
        ))}
      </div>
    </div>
  )
}

export default SpecialityMenu
