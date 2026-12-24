import React, { useContext, useMemo } from 'react'
import { AppContext } from '../context/AppContext'
import { useNavigate } from 'react-router-dom'
import DoctorCard from './DoctorCard'

const RelatedDoctors = ({ docId, speciality }) => {
  const { doctors, currencySymbol, favoriteDoctors, toggleFavoriteDoctor } = useContext(AppContext)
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
        {relDoc.map((item) => (
          <DoctorCard
            key={item._id}
            doctor={item}
            currencySymbol={currencySymbol}
            isFavorite={favoriteDoctors.includes(item._id)}
            onToggleFavorite={toggleFavoriteDoctor}
          />
        ))}
      </div>
    </div>
  )
}

export default RelatedDoctors
