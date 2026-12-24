import React, { useContext, useEffect, useMemo, useState } from 'react'
import { AdminContext } from '../../context/AdminContext'
import { AppContext } from '../../context/AppContext'

const DoctorsList = () => {
  const { doctors, aToken, getAllDoctors, changeAvailability } = useContext(AdminContext)
  const { currency } = useContext(AppContext)

  const [availabilityFilter, setAvailabilityFilter] = useState('All')
  const [specialityFilter, setSpecialityFilter] = useState('All')
  const [searchQuery, setSearchQuery] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [togglingId, setTogglingId] = useState(null)

  useEffect(() => {
    if (aToken) {
      Promise.resolve(getAllDoctors()).finally(() => setIsLoading(false))
    } else {
      setIsLoading(false)
    }
  }, [aToken])

  const specialities = useMemo(() => {
    const unique = new Set(doctors.map((doc) => doc.speciality).filter(Boolean))
    return [...unique].sort()
  }, [doctors])

  const counts = useMemo(() => ({
    All: doctors.length,
    Available: doctors.filter((d) => d.available).length,
    Unavailable: doctors.filter((d) => !d.available).length,
  }), [doctors])

  const filteredDoctors = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return doctors.filter((doc) => {
      const matchesAvail =
        availabilityFilter === 'All' ||
        (availabilityFilter === 'Available' ? doc.available : !doc.available)

      const matchesSpec = specialityFilter === 'All' || doc.speciality === specialityFilter

      const matchesQuery =
        !query ||
        doc.name?.toLowerCase().includes(query) ||
        doc.speciality?.toLowerCase().includes(query) ||
        doc.degree?.toLowerCase().includes(query) ||
        doc.email?.toLowerCase().includes(query)

      return matchesAvail && matchesSpec && matchesQuery
    })
  }, [doctors, availabilityFilter, specialityFilter, searchQuery])

  const handleToggleAvailability = async (docId) => {
    if (togglingId) return
    setTogglingId(docId)
    try {
      await changeAvailability(docId)
    } finally {
      setTogglingId(null)
    }
  }

  const availTabs = ['All', 'Available', 'Unavailable']

  return (
    <div className='w-full space-y-5'>
      {/* -------- Page Header -------- */}
      <div>
        <h1 className='text-xl sm:text-2xl font-semibold text-gray-900'>Doctors Directory</h1>
        <p className='text-xs sm:text-sm text-gray-500 mt-0.5'>
          Showing <strong className='text-gray-800'>{filteredDoctors.length}</strong> of{' '}
          <strong className='text-gray-800'>{doctors.length}</strong> doctors ·{' '}
          <strong className='text-emerald-600'>{counts.Available} available</strong>
        </p>
      </div>

      {/* -------- Filter Toolbar -------- */}
      <div className='bg-white border border-indigo-100 rounded-2xl p-4 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3'>
        <div className='flex flex-wrap gap-1.5 bg-[#F2F3FF] p-1 rounded-xl border border-indigo-100'>
          {availTabs.map((tab) => (
            <button
              key={tab}
              type='button'
              onClick={() => setAvailabilityFilter(tab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                availabilityFilter === tab
                  ? 'bg-primary text-white shadow-xs'
                  : 'text-gray-600 hover:text-primary'
              }`}
            >
              <span>{tab}</span>
              <span className={`px-1.5 py-0.5 rounded-full text-xs ${availabilityFilter === tab ? 'bg-white/20 text-white' : 'bg-white text-gray-500'}`}>
                {counts[tab]}
              </span>
            </button>
          ))}
        </div>

        <div className='flex flex-wrap items-center gap-2.5'>
          <input
            type='text'
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder='Search name, speciality, email...'
            aria-label='Search doctors'
            className='w-full sm:w-60 px-3.5 py-2 rounded-xl border border-indigo-100 bg-[#F8FAFF] text-xs text-gray-800 placeholder:text-gray-400 focus:bg-white focus:outline-none focus:border-primary'
          />

          <select
            value={specialityFilter}
            onChange={(e) => setSpecialityFilter(e.target.value)}
            aria-label='Filter by speciality'
            className='px-3 py-2 rounded-xl border border-indigo-100 bg-[#F8FAFF] text-xs font-medium text-gray-700 focus:outline-none focus:border-primary cursor-pointer'
          >
            <option value='All'>All Specialities</option>
            {specialities.map((spec) => (
              <option key={spec} value={spec}>
                {spec}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* -------- 5-Column Doctor Grid -------- */}
      {isLoading ? (
        <div className='bg-white border border-indigo-100 rounded-2xl p-10 text-center text-sm text-gray-500 shadow-xs'>
          Loading doctors directory...
        </div>
      ) : filteredDoctors.length > 0 ? (
        <div className='w-full grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4'>
          {filteredDoctors.map((item) => {
            const isToggling = togglingId === item._id
            return (
              <div
                key={item._id}
                className='bg-white border border-indigo-100 rounded-2xl overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col'
              >
                <div className='relative bg-[#F2F3FF] overflow-hidden'>
                  <img
                    className='w-full aspect-square object-cover object-top'
                    src={item.image}
                    alt={item.name}
                  />
                  <span className='absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full bg-white/95 text-primary text-xs font-bold shadow-xs'>
                    {currency}{item.fees}
                  </span>
                </div>

                <div className='p-3.5 flex-1 flex flex-col justify-between gap-3'>
                  <div>
                    <p className='text-sm font-semibold text-gray-900 truncate'>{item.name}</p>
                    <p className='text-xs font-medium text-primary mt-0.5 truncate'>{item.speciality}</p>
                    <p className='text-xs text-gray-400 mt-1 truncate'>
                      {item.degree} · {item.experience}
                    </p>
                  </div>

                  <div className='pt-2.5 border-t border-indigo-50 flex items-center justify-between'>
                    <button
                      type='button'
                      role='switch'
                      aria-checked={Boolean(item.available)}
                      disabled={isToggling}
                      onClick={() => handleToggleAvailability(item._id)}
                      className='inline-flex items-center gap-2 cursor-pointer disabled:opacity-60'
                    >
                      <span
                        className={`w-9 h-5 rounded-full p-0.5 transition-colors flex items-center ${
                          item.available ? 'bg-emerald-500 justify-end' : 'bg-gray-300 justify-start'
                        }`}
                      >
                        <span className='w-4 h-4 rounded-full bg-white shadow-xs' />
                      </span>
                      <span className={`text-xs font-semibold ${item.available ? 'text-emerald-700' : 'text-gray-500'}`}>
                        {isToggling ? 'Updating...' : item.available ? 'Available' : 'Unavailable'}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <div className='bg-white border border-indigo-100 rounded-2xl p-10 text-center space-y-3 shadow-xs'>
          <p className='text-base font-semibold text-gray-800'>No matching doctors found</p>
          <button
            type='button'
            onClick={() => { setAvailabilityFilter('All'); setSpecialityFilter('All'); setSearchQuery('') }}
            className='px-6 py-2 rounded-full bg-primary text-white text-xs font-semibold cursor-pointer hover:opacity-95'
          >
            Reset Filters
          </button>
        </div>
      )}
    </div>
  )
}

export default DoctorsList
