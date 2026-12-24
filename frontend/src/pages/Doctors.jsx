import React, { useContext, useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { AppContext } from '../context/AppContext'
import { specialityData } from '../assets/assets'
import DoctorCard, { HeartIcon } from '../components/DoctorCard'

const parseExperienceYears = (experience = '') => {
  const match = String(experience).match(/\d+/)
  return match ? Number(match[0]) : 0
}

const Doctors = () => {
  const { speciality } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  const [showFilter, setShowFilter] = useState(false)
  const [onlyAvailable, setOnlyAvailable] = useState(false)
  const [onlySaved, setOnlySaved] = useState(() => searchParams.get('saved') === '1')
  const [sortBy, setSortBy] = useState('default')
  const [searchQuery, setSearchQuery] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    if (searchParams.get('saved') === '1') {
      setOnlySaved(true)
    }
  }, [searchParams])

  const { doctors, currencySymbol, favoriteDoctors, toggleFavoriteDoctor } = useContext(AppContext)

  const specialityCounts = useMemo(() => {
    const counts = {}
    for (const doc of doctors) {
      counts[doc.speciality] = (counts[doc.speciality] || 0) + 1
    }
    return counts
  }, [doctors])

  const filterDoc = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    let list = doctors.filter((doc) => {
      const matchesSpeciality = !speciality || doc.speciality === speciality
      const matchesAvailability = !onlyAvailable || doc.available
      const matchesSaved = !onlySaved || favoriteDoctors.includes(doc._id)
      const matchesQuery =
        !query ||
        doc.name?.toLowerCase().includes(query) ||
        doc.speciality?.toLowerCase().includes(query) ||
        doc.degree?.toLowerCase().includes(query)
      return matchesSpeciality && matchesAvailability && matchesSaved && matchesQuery
    })

    if (sortBy === 'rating') {
      list = [...list].sort((a, b) => Number(b.averageRating || 0) - Number(a.averageRating || 0))
    } else if (sortBy === 'experience') {
      list = [...list].sort((a, b) => parseExperienceYears(b.experience) - parseExperienceYears(a.experience))
    } else if (sortBy === 'fees-low') {
      list = [...list].sort((a, b) => Number(a.fees) - Number(b.fees))
    } else if (sortBy === 'fees-high') {
      list = [...list].sort((a, b) => Number(b.fees) - Number(a.fees))
    }

    return list
  }, [doctors, speciality, onlyAvailable, onlySaved, favoriteDoctors, sortBy, searchQuery])

  const handleSelectSpeciality = (selected) => {
    if (!selected || speciality === selected) {
      navigate('/doctors')
    } else {
      navigate(`/doctors/${selected}`)
    }
    setShowFilter(false)
    scrollTo(0, 0)
  }

  return (
    <div className='space-y-5'>
      {/* -------- Top Summary & Controls Bar -------- */}
      <div className='bg-white border border-indigo-100 rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs'>
        <div>
          <h1 className='text-xl sm:text-2xl font-semibold text-gray-900'>
            {speciality ? speciality : 'All Specialists'}
          </h1>
          <p className='text-xs sm:text-sm text-gray-500 mt-0.5'>
            Showing <span className='font-semibold text-gray-800'>{filterDoc.length}</span> verified doctor{filterDoc.length === 1 ? '' : 's'} ready for appointment
          </p>
        </div>

        <div className='flex flex-wrap items-center gap-2.5'>
          <input
            type='text'
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder='Search name, speciality, degree...'
            aria-label='Search doctors'
            className='w-full sm:w-52 px-3.5 py-2 rounded-xl border border-indigo-100 bg-[#F8FAFF] text-xs font-medium text-gray-700 placeholder:text-gray-400 focus:bg-white focus:outline-none focus:border-primary'
          />

          <button
            type='button'
            onClick={() => setShowFilter((prev) => !prev)}
            className={`px-3.5 py-2 rounded-xl border text-xs font-medium transition-all md:hidden cursor-pointer ${showFilter ? 'bg-primary text-white border-primary' : 'bg-[#F8FAFF] border-indigo-100 text-gray-700'}`}
          >
            {showFilter ? 'Hide Specialities' : 'Filter Specialities'}
          </button>

          <button
            type='button'
            onClick={() => setOnlyAvailable((prev) => !prev)}
            className={`px-3.5 py-2 rounded-xl border text-xs font-medium transition-all cursor-pointer ${onlyAvailable ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-[#F8FAFF] border-indigo-100 text-gray-600 hover:bg-[#EEF2FF]'}`}
          >
            {onlyAvailable ? '✓ Available Only' : 'Available Only'}
          </button>

          <button
            type='button'
            onClick={() => {
              const next = !onlySaved
              setOnlySaved(next)
              if (!next && searchParams.get('saved')) {
                setSearchParams({})
              }
            }}
            className={`px-3.5 py-2 rounded-xl border text-xs font-medium transition-all cursor-pointer inline-flex items-center gap-1.5 ${onlySaved ? 'bg-rose-50 border-rose-200 text-rose-600' : 'bg-[#F8FAFF] border-indigo-100 text-gray-600 hover:bg-[#EEF2FF]'}`}
          >
            <HeartIcon filled={onlySaved} />
            <span>Saved</span>
            {favoriteDoctors.length > 0 && (
              <span className={`px-1.5 py-0.5 rounded-full text-[11px] leading-none ${onlySaved ? 'bg-rose-100 text-rose-700' : 'bg-white text-gray-500'}`}>
                {favoriteDoctors.length}
              </span>
            )}
          </button>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort doctors"
            className='px-3.5 py-2 rounded-xl border border-indigo-100 bg-[#F8FAFF] text-xs font-medium text-gray-700 focus:outline-none focus:border-primary cursor-pointer'
          >
            <option value="default">Sort: Default</option>
            <option value="rating">Highest Rated</option>
            <option value="experience">Most Experienced</option>
            <option value="fees-low">Fee: Low to High</option>
            <option value="fees-high">Fee: High to Low</option>
          </select>
        </div>
      </div>

      {/* -------- Sidebar + Responsive Doctor Grid -------- */}
      <div className='flex flex-col md:flex-row items-start gap-5'>
        {/* Left Specialities Sidebar */}
        <aside className={`w-full md:w-56 lg:w-60 shrink-0 bg-white border border-indigo-100 rounded-2xl p-3.5 shadow-xs space-y-1.5 ${showFilter ? 'block' : 'hidden md:block'}`}>
          <p className='px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-gray-400'>
            Specialities
          </p>

          <button
            type='button'
            onClick={() => handleSelectSpeciality(null)}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-all cursor-pointer ${!speciality ? 'bg-primary text-white shadow-xs' : 'text-gray-600 hover:bg-[#F2F3FF] hover:text-primary'}`}
          >
            <span>All Specialists</span>
            <span className={`px-2 py-0.5 rounded-full text-xs ${!speciality ? 'bg-white/20 text-white' : 'bg-[#F2F3FF] text-primary'}`}>
              {doctors.length}
            </span>
          </button>

          <div className='grid grid-cols-2 md:grid-cols-1 gap-1.5 pt-1'>
            {specialityData.map((item) => {
              const active = speciality === item.speciality
              const count = specialityCounts[item.speciality] || 0
              return (
                <button
                  type='button'
                  key={item.speciality}
                  onClick={() => handleSelectSpeciality(item.speciality)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-medium transition-all cursor-pointer ${active ? 'bg-primary text-white shadow-xs' : 'text-gray-600 hover:bg-[#F2F3FF] hover:text-primary'}`}
                >
                  <span className='truncate'>{item.speciality}</span>
                  <span className={`px-1.5 py-0.5 rounded-full text-xs shrink-0 ${active ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-500'}`}>
                    {count}
                  </span>
                </button>
              )
            })}
          </div>
        </aside>

        {/* Right Doctor Grid */}
        <div className='flex-1 w-full min-w-0'>
          {filterDoc.length > 0 ? (
            <div className='w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4'>
              {filterDoc.map((item) => (
                <DoctorCard
                  key={item._id}
                  doctor={item}
                  currencySymbol={currencySymbol}
                  isFavorite={favoriteDoctors.includes(item._id)}
                  onToggleFavorite={toggleFavoriteDoctor}
                />
              ))}
            </div>
          ) : (
            <div className='bg-white border border-indigo-100 rounded-2xl p-10 text-center space-y-3 shadow-xs'>
              <p className='text-base font-semibold text-gray-800'>No matching doctors found</p>
              <p className='text-sm text-gray-500'>Try clearing your saved, availability, or speciality filter to see all doctors.</p>
              <button
                type='button'
                onClick={() => { setOnlyAvailable(false); setOnlySaved(false); setSortBy('default'); setSearchQuery(''); navigate('/doctors') }}
                className='px-6 py-2.5 rounded-full bg-primary text-white text-xs font-medium cursor-pointer hover:opacity-95'
              >
                Reset Filters
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default Doctors
