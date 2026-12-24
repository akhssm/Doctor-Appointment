import React, { useContext, useMemo } from 'react'
import { AppContext } from '../context/AppContext'
import { useNavigate } from 'react-router-dom'

const RelatedDoctors = ({ docId, speciality }) => {
  const { doctors, currencySymbol } = useContext(AppContext)
  const navigate = useNavigate()

  const relDoc = useMemo(() => {
    if (!doctors.length || !speciality) return []
    return doctors.filter((doc) => doc.speciality === speciality && doc._id !== docId).slice(0, 5)
  }, [doctors, docId, speciality])

  if (!relDoc.length) return null

  return (
    <div className='space-y-4 pt-4'>
      <div className='flex flex-col sm:flex-row sm:items-end justify-between gap-2'>
        <div>
          <h2 className='text-xl sm:text-2xl font-semibold text-gray-900'>Related {speciality}s</h2>
          <p className='text-xs sm:text-sm text-gray-600 mt-0.5'>
            Other verified specialists in the same department
          </p>
        </div>

        <button
          type='button'
          onClick={() => { navigate(`/doctors/${speciality}`); scrollTo(0, 0) }}
          className='text-xs sm:text-sm font-semibold text-primary hover:underline self-start sm:self-auto cursor-pointer'
        >
          View All {speciality}s →
        </button>
      </div>

      <div className='w-full grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4'>
        {relDoc.map((item, index) => (
          <div
            onClick={() => { navigate(`/appointment/${item._id}`); scrollTo(0, 0) }}
            className='group bg-white border border-indigo-100 rounded-2xl overflow-hidden shadow-xs hover:shadow-md hover:border-primary/40 hover:-translate-y-1.5 transition-all duration-300 cursor-pointer flex flex-col'
            key={item._id || index}
          >
            <div className='relative bg-[#F2F3FF] overflow-hidden'>
              <img
                className='w-full aspect-square object-cover object-top group-hover:scale-103 transition-transform duration-300'
                src={item.image}
                alt={item.name}
              />
              <span
                className={`absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-white/95 shadow-xs ${item.available ? 'text-emerald-600' : 'text-gray-500'}`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${item.available ? 'bg-emerald-500' : 'bg-gray-400'}`} />
                {item.available ? 'Available' : 'Not Available'}
              </span>
            </div>

            <div className='p-3.5 flex-1 flex flex-col justify-between gap-2.5'>
              <div>
                <p className='text-gray-900 text-sm sm:text-base font-semibold group-hover:text-primary transition-colors truncate'>
                  {item.name}
                </p>
                <p className='text-gray-500 text-xs mt-0.5 truncate'>{item.speciality}</p>
              </div>

              <div className='flex items-center justify-between pt-2 border-t border-indigo-50 text-xs'>
                <span className='text-gray-500'>{item.experience}</span>
                <span className='font-semibold text-primary'>
                  {currencySymbol}{item.fees} · Book →
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default RelatedDoctors
