import React, { useContext, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { AppContext } from '../context/AppContext'

const parseExperienceYears = (experience = '') => {
  const match = String(experience).match(/\d+/)
  return match ? Number(match[0]) : 0
}

const TopDoctors = () => {

  const navigate = useNavigate()
  const { doctors, currencySymbol } = useContext(AppContext)

  const bestDoctors = useMemo(() => {
    const sorted = [...doctors].sort((a, b) => {
      if (a.available !== b.available) return a.available ? -1 : 1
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
        {bestDoctors.map((item, index) => (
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
              <span className='absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold bg-amber-50/95 text-amber-700 border border-amber-200/70 shadow-xs'>
                ★ Top Rated
              </span>
            </div>

            <div className='p-4 flex-1 flex flex-col justify-between gap-3'>
              <div>
                <p className='text-gray-900 text-base sm:text-lg font-semibold group-hover:text-primary transition-colors'>
                  {item.name}
                </p>
                <p className='text-gray-500 text-sm mt-0.5'>{item.speciality}</p>
              </div>

              <div className='flex items-center justify-between pt-2.5 border-t border-indigo-50 text-xs'>
                <span className='text-gray-500'>{item.experience}</span>
                <span className='font-semibold text-primary'>
                  {currencySymbol}{item.fees} · Book →
                </span>
              </div>
            </div>
          </div>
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
