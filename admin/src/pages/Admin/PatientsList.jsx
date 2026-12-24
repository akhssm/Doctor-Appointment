import React, { useContext, useEffect, useMemo, useState } from 'react'
import { AdminContext } from '../../context/AdminContext'
import { AppContext } from '../../context/AppContext'
import { toast } from 'react-toastify'
import { downloadCsvFile } from '../../utils/adminConstants'

const PatientsList = () => {
  const { aToken, patients, getAllPatients } = useContext(AdminContext)
  const { calculateAge, currency } = useContext(AppContext)

  const [activityFilter, setActivityFilter] = useState('All')
  const [searchQuery, setSearchQuery] = useState('')
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (aToken) {
      Promise.resolve(getAllPatients()).finally(() => setIsLoading(false))
    } else {
      setIsLoading(false)
    }
  }, [aToken])

  const counts = useMemo(() => ({
    All: patients.length,
    Booked: patients.filter((p) => Number(p.stats?.totalBookings || 0) > 0).length,
    New: patients.filter((p) => Number(p.stats?.totalBookings || 0) === 0).length,
  }), [patients])

  const totalPatientSpend = useMemo(
    () => patients.reduce((sum, p) => sum + Number(p.stats?.totalSpent || 0), 0),
    [patients]
  )

  const filteredPatients = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return patients.filter((p) => {
      const bookings = Number(p.stats?.totalBookings || 0)
      const matchesActivity =
        activityFilter === 'All' ||
        (activityFilter === 'Booked' && bookings > 0) ||
        (activityFilter === 'New' && bookings === 0)

      const matchesQuery =
        !query ||
        p.name?.toLowerCase().includes(query) ||
        p.email?.toLowerCase().includes(query) ||
        p.phone?.toLowerCase().includes(query)

      return matchesActivity && matchesQuery
    })
  }, [patients, activityFilter, searchQuery])

  const handleExportCsv = () => {
    if (!filteredPatients.length) {
      return toast.info('No patients to export.')
    }
    const headers = ['#', 'Name', 'Email', 'Phone', 'Gender', 'Age', 'Bookings', 'Completed', 'Upcoming', 'Total Spent']
    const rows = filteredPatients.map((p, idx) => [
      idx + 1,
      p.name || '',
      p.email || '',
      p.phone || '',
      p.gender || 'Not Selected',
      calculateAge(p.dob),
      p.stats?.totalBookings ?? 0,
      p.stats?.completedBookings ?? 0,
      p.stats?.upcomingBookings ?? 0,
      `${currency}${p.stats?.totalSpent ?? 0}`,
    ])
    downloadCsvFile(`patients-${activityFilter.toLowerCase()}.csv`, headers, rows)
  }

  const tabs = [
    { key: 'All', label: 'All Patients' },
    { key: 'Booked', label: 'With Bookings' },
    { key: 'New', label: 'No Bookings Yet' },
  ]

  return (
    <div className='w-full space-y-5'>
      {/* -------- Page Header -------- */}
      <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-3'>
        <div>
          <h1 className='text-xl sm:text-2xl font-semibold text-gray-900'>Patients Directory</h1>
          <p className='text-xs sm:text-sm text-gray-500 mt-0.5'>
            Showing <strong className='text-gray-800'>{filteredPatients.length}</strong> of{' '}
            <strong className='text-gray-800'>{patients.length}</strong> registered patients · Collected spend{' '}
            <strong className='text-primary'>{currency}{totalPatientSpend.toLocaleString()}</strong>
          </p>
        </div>

        <button
          type='button'
          onClick={handleExportCsv}
          className='px-4 py-2 rounded-xl bg-white hover:bg-[#F2F3FF] border border-indigo-100 text-xs font-semibold text-primary shadow-xs transition-colors cursor-pointer self-start sm:self-auto'
        >
          ⬇ Export CSV
        </button>
      </div>

      {/* -------- Filter Toolbar -------- */}
      <div className='bg-white border border-indigo-100 rounded-2xl p-4 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3'>
        <div className='flex flex-wrap gap-1.5 bg-[#F2F3FF] p-1 rounded-xl border border-indigo-100'>
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type='button'
              onClick={() => setActivityFilter(tab.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                activityFilter === tab.key
                  ? 'bg-primary text-white shadow-xs'
                  : 'text-gray-600 hover:text-primary'
              }`}
            >
              <span>{tab.label}</span>
              <span className={`px-1.5 py-0.5 rounded-full text-xs ${activityFilter === tab.key ? 'bg-white/20 text-white' : 'bg-white text-gray-500'}`}>
                {counts[tab.key]}
              </span>
            </button>
          ))}
        </div>

        <input
          type='text'
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder='Search patient name, email, or phone...'
          aria-label='Search patients'
          className='w-full sm:w-72 px-3.5 py-2 rounded-xl border border-indigo-100 bg-[#F8FAFF] text-xs text-gray-800 placeholder:text-gray-400 focus:bg-white focus:outline-none focus:border-primary'
        />
      </div>

      {/* -------- Patients Table -------- */}
      <div className='bg-white border border-indigo-100 rounded-2xl shadow-xs overflow-hidden'>
        <div className='hidden xl:grid grid-cols-[0.4fr_2fr_1.6fr_0.9fr_1.4fr_0.8fr] items-center gap-3 px-6 py-3.5 border-b border-indigo-100 bg-[#F8FAFF] text-xs font-bold uppercase tracking-wider text-gray-400'>
          <p>#</p>
          <p>Patient</p>
          <p>Contact</p>
          <p>Demographics</p>
          <p>Bookings Summary</p>
          <p className='text-right'>Spent</p>
        </div>

        {isLoading ? (
          <div className='px-6 py-12 text-center text-sm text-gray-500'>
            Loading registered patients...
          </div>
        ) : filteredPatients.length > 0 ? (
          <div className='divide-y divide-indigo-50'>
            {filteredPatients.map((p, index) => {
              const s = p.stats || {}
              return (
                <div
                  key={p._id || index}
                  className='grid grid-cols-1 xl:grid-cols-[0.4fr_2fr_1.6fr_0.9fr_1.4fr_0.8fr] items-center gap-3 px-5 sm:px-6 py-3.5 hover:bg-[#F8FAFF] transition-colors text-xs sm:text-sm'
                >
                  <p className='hidden xl:block text-xs font-medium text-gray-400'>{index + 1}</p>

                  {/* Patient */}
                  <div className='flex items-center gap-3 min-w-0'>
                    <img
                      className='w-9 h-9 rounded-full object-cover bg-[#F2F3FF] border border-indigo-100 shrink-0'
                      src={p.image}
                      alt={p.name || 'Patient'}
                    />
                    <div className='min-w-0'>
                      <p className='font-semibold text-gray-900 truncate'>{p.name}</p>
                      <p className='text-xs text-gray-400 truncate'>
                        {[p.address?.line1, p.address?.line2].filter(Boolean).join(', ') || 'No address saved'}
                      </p>
                    </div>
                  </div>

                  {/* Contact */}
                  <div className='text-xs min-w-0'>
                    <p className='font-medium text-gray-800 truncate'>{p.email}</p>
                    <p className='text-gray-500 mt-0.5'>{p.phone && p.phone !== '0000000000' ? p.phone : 'No phone'}</p>
                  </div>

                  {/* Demographics */}
                  <div className='text-xs text-gray-600'>
                    <p className='font-medium text-gray-800'>{p.gender || 'Not Selected'}</p>
                    <p className='text-gray-400 mt-0.5'>Age: {calculateAge(p.dob)}</p>
                  </div>

                  {/* Bookings Breakdown */}
                  <div className='flex flex-wrap gap-1.5 text-[11px]'>
                    <span className='px-2 py-0.5 rounded-full bg-[#F2F3FF] text-primary font-semibold'>
                      {s.totalBookings ?? 0} total
                    </span>
                    {Number(s.upcomingBookings) > 0 && (
                      <span className='px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 font-semibold'>
                        {s.upcomingBookings} upcoming
                      </span>
                    )}
                    {Number(s.completedBookings) > 0 && (
                      <span className='px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold'>
                        {s.completedBookings} done
                      </span>
                    )}
                  </div>

                  {/* Total Spent */}
                  <p className='xl:text-right text-sm font-bold text-gray-900 tabular-nums'>
                    <span className='xl:hidden text-xs font-medium text-gray-400 mr-1'>Spent:</span>
                    {currency}{Number(s.totalSpent || 0).toLocaleString()}
                  </p>
                </div>
              )
            })}
          </div>
        ) : (
          <div className='px-6 py-12 text-center space-y-3'>
            <p className='text-sm font-semibold text-gray-800'>No matching patients found</p>
            <button
              type='button'
              onClick={() => { setActivityFilter('All'); setSearchQuery('') }}
              className='px-5 py-2 rounded-full bg-primary text-white text-xs font-semibold cursor-pointer hover:opacity-95'
            >
              Reset Filters
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export default PatientsList
