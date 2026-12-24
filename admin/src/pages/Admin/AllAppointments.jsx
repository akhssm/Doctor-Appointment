import React, { useContext, useEffect, useMemo, useState } from 'react'
import { AdminContext } from '../../context/AdminContext'
import { AppContext } from '../../context/AppContext'
import { toast } from 'react-toastify'

const escapeCsv = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`

const AllAppointments = () => {
  const { aToken, appointments, getAllAppointments, cancelAppointment, doctors, getAllDoctors } = useContext(AdminContext)
  const { calculateAge, slotDateFormat, currency } = useContext(AppContext)

  const [statusFilter, setStatusFilter] = useState('All')
  const [paymentFilter, setPaymentFilter] = useState('All')
  const [searchQuery, setSearchQuery] = useState('')
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (aToken) {
      Promise.all([getAllAppointments(), getAllDoctors()]).finally(() => setIsLoading(false))
    } else {
      setIsLoading(false)
    }
  }, [aToken])

  const doctorsById = useMemo(
    () => Object.fromEntries(doctors.map((doc) => [doc._id, doc])),
    [doctors]
  )

  const orderedAppointments = useMemo(() => [...appointments].reverse(), [appointments])

  const counts = useMemo(() => ({
    All: orderedAppointments.length,
    Upcoming: orderedAppointments.filter((i) => !i.cancelled && !i.isCompleted).length,
    Completed: orderedAppointments.filter((i) => i.isCompleted).length,
    Cancelled: orderedAppointments.filter((i) => i.cancelled && !i.isCompleted).length,
  }), [orderedAppointments])

  const filteredAppointments = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return orderedAppointments.filter((item) => {
      const matchesStatus =
        statusFilter === 'All' ||
        (statusFilter === 'Upcoming' && !item.cancelled && !item.isCompleted) ||
        (statusFilter === 'Completed' && item.isCompleted) ||
        (statusFilter === 'Cancelled' && item.cancelled && !item.isCompleted)

      const matchesPayment =
        paymentFilter === 'All' ||
        (paymentFilter === 'Paid' && Boolean(item.payment)) ||
        (paymentFilter === 'Unpaid' && !item.payment)

      const matchesQuery =
        !query ||
        item.userData?.name?.toLowerCase().includes(query) ||
        item.docData?.name?.toLowerCase().includes(query) ||
        item.docData?.speciality?.toLowerCase().includes(query)

      return matchesStatus && matchesPayment && matchesQuery
    })
  }, [orderedAppointments, statusFilter, paymentFilter, searchQuery])

  const filteredTotalFees = useMemo(
    () => filteredAppointments.reduce((sum, item) => sum + Number(item.amount || 0), 0),
    [filteredAppointments]
  )

  const handleExportCsv = () => {
    if (!filteredAppointments.length) {
      return toast.info('No appointments to export.')
    }

    const headers = ['#', 'Patient', 'Age', 'Date', 'Time', 'Doctor', 'Speciality', 'Payment', 'Fee', 'Status']
    const csvRows = filteredAppointments.map((item, idx) => {
      const status = item.cancelled ? 'Cancelled' : item.isCompleted ? 'Completed' : 'Upcoming'
      return [
        idx + 1,
        item.userData?.name || '',
        calculateAge(item.userData?.dob),
        slotDateFormat(item.slotDate),
        item.slotTime || '',
        item.docData?.name || '',
        item.docData?.speciality || '',
        item.payment ? 'Paid' : 'Unpaid',
        `${currency}${item.amount ?? 0}`,
        status,
      ].map(escapeCsv).join(',')
    })

    const csvContent = [headers.map(escapeCsv).join(','), ...csvRows].join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `medicura-appointments-${statusFilter.toLowerCase()}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  const tabs = ['All', 'Upcoming', 'Completed', 'Cancelled']

  return (
    <div className='w-full space-y-5'>
      {/* -------- Top Title & CSV Export -------- */}
      <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-3'>
        <div>
          <h1 className='text-xl sm:text-2xl font-semibold text-gray-900'>All Appointments</h1>
          <p className='text-xs sm:text-sm text-gray-500 mt-0.5'>
            Showing <strong className='text-gray-800'>{filteredAppointments.length}</strong> appointments · Total fees{' '}
            <strong className='text-primary'>{currency}{filteredTotalFees.toLocaleString()}</strong>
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
              key={tab}
              type='button'
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                statusFilter === tab
                  ? 'bg-primary text-white shadow-xs'
                  : 'text-gray-600 hover:text-primary'
              }`}
            >
              <span>{tab}</span>
              <span className={`px-1.5 py-0.5 rounded-full text-xs ${statusFilter === tab ? 'bg-white/20 text-white' : 'bg-white text-gray-500'}`}>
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
            placeholder='Search patient or doctor...'
            aria-label='Search appointments'
            className='w-full sm:w-56 px-3.5 py-2 rounded-xl border border-indigo-100 bg-[#F8FAFF] text-xs text-gray-800 placeholder:text-gray-400 focus:bg-white focus:outline-none focus:border-primary'
          />

          <select
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
            aria-label='Filter by payment'
            className='px-3 py-2 rounded-xl border border-indigo-100 bg-[#F8FAFF] text-xs font-medium text-gray-700 focus:outline-none focus:border-primary cursor-pointer'
          >
            <option value='All'>All Payments</option>
            <option value='Paid'>Paid Only</option>
            <option value='Unpaid'>Unpaid Only</option>
          </select>
        </div>
      </div>

      {/* -------- Evenly Aligned Appointments Table -------- */}
      <div className='bg-white border border-indigo-100 rounded-2xl shadow-xs overflow-hidden'>
        <div className='hidden lg:grid grid-cols-[0.4fr_1.8fr_0.6fr_1.6fr_2fr_1fr_0.7fr_1.1fr] items-center gap-3 px-6 py-3.5 border-b border-indigo-100 bg-[#F8FAFF] text-xs font-bold uppercase tracking-wider text-gray-400'>
          <p>#</p>
          <p>Patient</p>
          <p>Age</p>
          <p>Date &amp; Time</p>
          <p>Doctor</p>
          <p className='text-center'>Payment</p>
          <p className='text-right'>Fee</p>
          <p className='text-right'>Status / Action</p>
        </div>

        {isLoading ? (
          <div className='px-6 py-12 text-center text-sm text-gray-500'>
            Loading appointments...
          </div>
        ) : filteredAppointments.length > 0 ? (
          <div className='divide-y divide-indigo-50'>
            {filteredAppointments.map((item, index) => (
              <div
                key={item._id || index}
                className='grid grid-cols-1 lg:grid-cols-[0.4fr_1.8fr_0.6fr_1.6fr_2fr_1fr_0.7fr_1.1fr] items-center gap-3 px-5 sm:px-6 py-3.5 hover:bg-[#F8FAFF] transition-colors text-xs sm:text-sm'
              >
                <p className='hidden lg:block text-xs font-medium text-gray-400'>{index + 1}</p>

                {/* Patient */}
                <div className='flex items-center gap-2.5 min-w-0'>
                  <img
                    className='w-8 h-8 rounded-full object-cover bg-[#F2F3FF] border border-indigo-100 shrink-0'
                    src={item.userData?.image}
                    alt={item.userData?.name || 'Patient'}
                  />
                  <span className='font-semibold text-gray-900 truncate'>{item.userData?.name}</span>
                </div>

                {/* Age */}
                <p className='text-xs text-gray-600'>
                  <span className='lg:hidden font-semibold text-gray-400 mr-1'>Age:</span>
                  {calculateAge(item.userData?.dob)}
                </p>

                {/* Date & Time */}
                <p className='text-xs text-gray-700'>
                  <span className='font-medium text-gray-900'>{slotDateFormat(item.slotDate)}</span>
                  <span className='text-gray-400'> · </span>
                  <span>{item.slotTime}</span>
                </p>

                {/* Doctor */}
                <div className='flex items-center gap-2.5 min-w-0'>
                  <img
                    className='w-8 h-8 rounded-full object-cover object-top bg-[#F2F3FF] border border-indigo-100 shrink-0'
                    src={doctorsById[item.docId]?.image || item.docData?.image}
                    alt={item.docData?.name || 'Doctor'}
                  />
                  <div className='min-w-0'>
                    <p className='text-xs sm:text-sm font-semibold text-gray-800 truncate'>{item.docData?.name}</p>
                    <p className='text-xs text-gray-400 truncate'>{item.docData?.speciality}</p>
                  </div>
                </div>

                {/* Payment */}
                <div className='flex lg:justify-center'>
                  <span
                    className={`inline-flex items-center justify-center min-w-20 px-3 py-1 rounded-full text-xs font-semibold border ${
                      item.payment
                        ? 'bg-indigo-50 text-primary border-indigo-200'
                        : 'bg-amber-50 text-amber-700 border-amber-200'
                    }`}
                  >
                    {item.payment ? 'Paid' : 'Unpaid'}
                  </span>
                </div>

                {/* Fee */}
                <p className='lg:text-right text-sm font-bold text-gray-900 tabular-nums'>
                  <span className='lg:hidden text-xs font-medium text-gray-400 mr-1'>Fee:</span>
                  {currency}{item.amount}
                </p>

                {/* Status / Action */}
                <div className='flex lg:justify-end'>
                  {item.cancelled ? (
                    <span className='inline-flex items-center justify-center min-w-24 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-600 border border-rose-200'>
                      Cancelled
                    </span>
                  ) : item.isCompleted ? (
                    <span className='inline-flex items-center justify-center min-w-24 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200'>
                      Completed
                    </span>
                  ) : (
                    <button
                      type='button'
                      onClick={() => cancelAppointment(item._id)}
                      className='inline-flex items-center justify-center min-w-24 px-3 py-1 rounded-full bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 text-xs font-semibold transition-colors cursor-pointer'
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className='px-6 py-12 text-center space-y-3'>
            <p className='text-sm font-semibold text-gray-800'>No matching appointments found</p>
            <button
              type='button'
              onClick={() => { setStatusFilter('All'); setPaymentFilter('All'); setSearchQuery('') }}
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

export default AllAppointments
