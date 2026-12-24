import React, { useContext, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { AppContext } from '../context/AppContext'
import DoctorCard from './DoctorCard'

const parseExperienceYears = (experience = '') => {
  const match = String(experience).match(/\d+/)
  return match ? Number(match[0]) : 0
}

const TopDoctors = () => {
  const navigate = useNavigate()
  const { doctors, currencySymbol, favoriteDoctors, toggleFavoriteDoctor } = useContext(AppContext)

  const bestDoctors = useMemo(() => {
    const sorted = [...doctors].sort((a, b) => {
      if (a.available !== b.available) return a.available ? -1 : 1
      const ratingDiff = Number(b.averageRating || 0) - Number(a.averageRating || 0)
      if (ratingDiff !== 0) return ratingDiff
      return parseExperienceYears(b.experience) - parseExperienceYears(a.experience)
    })

    const seenSpecialities = new Set()
    const picked = []

    for (const doc of sorted) {
      if (!seenSpecialities.has(doc.speciality)) {
        seenSpecialities.add(doc.speciality)
        picked.push(doc)
      }
    }

    return picked
  }, [doctors])

  return (
    <div className='flex flex-col items-center gap-3 my-10 text-gray-900'>
      <span className='text-xs font-semibold uppercase tracking-wider text-primary bg-white/90 border border-indigo-100 px-3.5 py-1 rounded-full'>
        Top Rated Specialists
      </span>
      <h2 className='text-2xl sm:text-3xl font-semibold text-center'>Best &amp; Top-Rated Doctors</h2>
      <p className='max-w-lg text-center text-sm text-gray-600'>
        Featuring one top-rated, most experienced specialist from each of our {bestDoctors.length} medical specializations.
      </p>

      <div className='w-full grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-5 pt-6'>
        {bestDoctors.map((item) => (
          <DoctorCard
            key={item._id}
            doctor={item}
            currencySymbol={currencySymbol}
            isFavorite={favoriteDoctors.includes(item._id)}
            onToggleFavorite={toggleFavoriteDoctor}
            showTopRatedBadge
          />
        ))}
      </div>

      <button
        onClick={() => { navigate('/doctors'); scrollTo(0, 0) }}
        className='bg-white hover:bg-primary text-primary hover:text-white border border-indigo-200 font-medium px-12 py-3 rounded-full mt-8 transition-all cursor-pointer shadow-xs'
      >
        View All Doctors
      </button>
    </div>
  )
}

export default TopDoctors
