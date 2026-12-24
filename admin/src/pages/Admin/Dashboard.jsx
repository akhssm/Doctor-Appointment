import React, { useContext, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AdminContext } from '../../context/AdminContext'
import { AppContext } from '../../context/AppContext'
import { assets } from '../../assets/assets'

const SLICE_COLORS = ['#5f6fff', '#7c3aed', '#0ea5e9', '#10b981', '#f59e0b', '#ec4899']

const Dashboard = () => {
  const navigate = useNavigate()
  const {
    aToken,
    dashData,
    getDashData,
    appointments,
    getAllAppointments,
    doctors,
    getAllDoctors,
    cancelAppointment,
  } = useContext(AdminContext)

  const { slotDateFormat, currency } = useContext(AppContext)

  const [chartMode, setChartMode] = useState('speciality')
  const [dateRange, setDateRange] = useState('all')
  const [activeSlice, setActiveSlice] = useState(0)
  const [isRefreshing, setIsRefreshing] = useState(false)

  const refreshAll = async () => {
    if (!aToken || isRefreshing) return
    setIsRefreshing(true)
    try {
      await Promise.all([getDashData(), getAllAppointments(), getAllDoctors()])
    } finally {
      setIsRefreshing(false)
    }
  }

  useEffect(() => {
    if (aToken) {
      getDashData()
      getAllAppointments()
      getAllDoctors()
    }
  }, [aToken])

  const rangedAppointments = useMemo(() => {
    if (dateRange === 'all') return appointments
    const now = new Date()
    let cutoff = 0
    if (dateRange === 'today') {
      const start = new Date(now)
      start.setHours(0, 0, 0, 0)
      cutoff = start.getTime()
    } else if (dateRange === '7d') {
      cutoff = now.getTime() - 7 * 24 * 60 * 60 * 1000
    } else if (dateRange === '30d') {
      cutoff = now.getTime() - 30 * 24 * 60 * 60 * 1000
    }
    return appointments.filter((item) => Number(item.date || 0) >= cutoff)
  }, [appointments, dateRange])

  const analytics = useMemo(() => {
    const source = rangedAppointments
    const totalCount = source.length
    const completedCount = source.filter((item) => item.isCompleted).length
    const cancelledCount = source.filter((item) => item.cancelled && !item.isCompleted).length
    const upcomingCount = source.filter((item) => !item.cancelled && !item.isCompleted).length
    const onlinePaidCount = source.filter((item) => item.payment && !item.cancelled).length
    const refundDueCount = appointments.filter((item) => item.cancelled && item.payment && !item.refunded).length
    const totalRevenue = source.reduce(
      (sum, item) => sum + (!item.cancelled && (item.isCompleted || item.payment) ? Number(item.amount || 0) : 0),
      0
    )

    const paidOnlineRevenue = source.reduce(
      (sum, item) => sum + (!item.cancelled && item.payment ? Number(item.amount || 0) : 0),
      0
    )
    const cashCompletedRevenue = source.reduce(
      (sum, item) => sum + (item.isCompleted && !item.payment ? Number(item.amount || 0) : 0),
      0
    )
    const pendingRevenue = source.reduce(
      (sum, item) => sum + (!item.cancelled && !item.isCompleted && !item.payment ? Number(item.amount || 0) : 0),
      0
    )

    const bySpecialityMap = {}
    for (const item of source) {
      if (item.cancelled || !(item.isCompleted || item.payment)) continue
      const spec = item.docData?.speciality || 'General'
      if (!bySpecialityMap[spec]) {
        bySpecialityMap[spec] = { label: spec, amount: 0, count: 0 }
      }
      bySpecialityMap[spec].amount += Number(item.amount || 0)
      bySpecialityMap[spec].count += 1
    }

    const sortedSpecs = Object.values(bySpecialityMap).sort((a, b) => b.amount - a.amount)
    const topSpecs = sortedSpecs.slice(0, 4)
    const otherSpecs = sortedSpecs.slice(4)
    if (otherSpecs.length > 0) {
      topSpecs.push({
        label: 'Others',
        amount: otherSpecs.reduce((s, x) => s + x.amount, 0),
        count: otherSpecs.reduce((s, x) => s + x.count, 0),
      })
    }

    const specialitySlices = topSpecs.map((item, idx) => ({
      ...item,
      color: SLICE_COLORS[idx % SLICE_COLORS.length],
    }))

    const paymentSlices = [
      { label: 'Paid Online (Stripe)', amount: paidOnlineRevenue, count: onlinePaidCount, color: '#5f6fff' },
      { label: 'Completed (Cash)', amount: cashCompletedRevenue, count: source.filter((i) => i.isCompleted && !i.payment).length, color: '#10b981' },
      { label: 'Pending Unpaid', amount: pendingRevenue, count: source.filter((i) => !i.cancelled && !i.isCompleted && !i.payment).length, color: '#f59e0b' },
    ].filter((s) => s.amount > 0)

    const availableDoctors = doctors.filter((d) => d.available).length
    const completionRate = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0
    const topDepartment = sortedSpecs[0] || null

    return {
      totalCount,
      completedCount,
      cancelledCount,
      upcomingCount,
      onlinePaidCount,
      refundDueCount,
      totalRevenue,
      specialitySlices,
      paymentSlices,
      availableDoctors,
      completionRate,
      topDepartment,
    }
  }, [rangedAppointments, appointments, doctors])

  const activeSlices = chartMode === 'speciality' ? analytics.specialitySlices : analytics.paymentSlices
  const chartTotal = activeSlices.reduce((sum, s) => sum + s.amount, 0)
  const safeActiveIdx = activeSlice < activeSlices.length ? activeSlice : 0
  const highlightedSlice = activeSlices[safeActiveIdx]

  const doctorsById = useMemo(
    () => Object.fromEntries(doctors.map((doc) => [doc._id, doc])),
    [doctors]
  )

  useEffect(() => {
    setActiveSlice(0)
  }, [chartMode])

  if (!dashData) {
    return (
      <div className='bg-white border border-indigo-100 rounded-2xl p-10 text-center text-sm text-gray-500 shadow-xs'>
        Loading dashboard analytics...
      </div>
    )
  }

  const latestBookings = rangedAppointments.length > 0
    ? [...rangedAppointments].reverse().slice(0, 6)
    : dateRange === 'all'
      ? [...(dashData.latestAppointments || [])]
      : []

  const displayedRevenue = dateRange === 'all' ? Number(dashData.earnings ?? analytics.totalRevenue) : analytics.totalRevenue
  const displayedBookingsCount = dateRange === 'all' ? dashData.appointments : analytics.totalCount

  const kpis = [
    {
      label: 'Total Revenue',
      value: `${currency}${displayedRevenue.toLocaleString()}`,
      badge: `${analytics.onlinePaidCount} paid online`,
      badgeCls: 'bg-emerald-50 text-emerald-700',
      icon: assets.earning_icon,
    },
    {
      label: 'Appointments',
      value: displayedBookingsCount,
      badge: `${analytics.upcomingCount} upcoming`,
      badgeCls: 'bg-[#EEF2FF] text-primary',
      icon: assets.appointments_icon,
    },
    {
      label: 'Doctors',
      value: dashData.doctors,
      badge: `${analytics.availableDoctors || dashData.doctors} available`,
      badgeCls: 'bg-sky-50 text-sky-700',
      icon: assets.doctor_icon,
    },
    {
      label: 'Patients',
      value: dashData.patients,
      badge: 'Registered users',
      badgeCls: 'bg-violet-50 text-violet-700',
      icon: assets.patients_icon,
    },
  ]

  const rangeOptions = [
    { id: 'all', label: 'All Time' },
    { id: '30d', label: '30 Days' },
    { id: '7d', label: '7 Days' },
    { id: 'today', label: 'Today' },
  ]

  const statusBars = [
    { label: 'Completed', count: analytics.completedCount, color: '#10b981' },
    { label: 'Upcoming', count: analytics.upcomingCount, color: '#5f6fff' },
    { label: 'Cancelled', count: analytics.cancelledCount, color: '#f43f5e' },
  ]

  const radius = 62
  const circumference = 2 * Math.PI * radius
  let cumulativeOffset = 0

  return (
    <div className='w-full space-y-6'>
      {/* -------- Header Row -------- */}
      <div className='flex flex-col xl:flex-row xl:items-center justify-between gap-3'>
        <div>
          <h1 className='text-xl sm:text-2xl font-semibold text-gray-900'>Admin Overview</h1>
          <p className='text-xs sm:text-sm text-gray-500 mt-0.5'>
            Real-time clinic revenue, department performance, and recent bookings
          </p>
        </div>

        <div className='flex flex-wrap items-center gap-2.5'>
          {analytics.refundDueCount > 0 && (
            <button
              type='button'
              onClick={() => navigate('/all-appointments')}
              className='px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-xs font-semibold text-amber-800 transition-colors cursor-pointer'
            >
              {analytics.refundDueCount} Refund{analytics.refundDueCount === 1 ? '' : 's'} Pending →
            </button>
          )}

          <div className='flex bg-white p-1 rounded-xl border border-indigo-100 shadow-xs'>
            {rangeOptions.map((opt) => (
              <button
                key={opt.id}
                type='button'
                onClick={() => setDateRange(opt.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  dateRange === opt.id
                    ? 'bg-primary text-white shadow-xs'
                    : 'text-gray-600 hover:text-primary'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type='button'
            disabled={isRefreshing}
            onClick={refreshAll}
            className='px-4 py-2 rounded-xl bg-white hover:bg-[#F2F3FF] border border-indigo-100 text-xs font-semibold text-gray-700 hover:text-primary transition-colors cursor-pointer disabled:opacity-60'
          >
            {isRefreshing ? 'Refreshing...' : '↻ Refresh'}
          </button>
        </div>
      </div>

      {/* -------- 4 KPI Cards -------- */}
      <div className='grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4'>
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className='bg-white border border-indigo-100 rounded-2xl p-5 shadow-xs flex items-center gap-4 hover:shadow-md transition-shadow'
          >
            <img className='w-12 h-12 shrink-0' src={kpi.icon} alt="" />
            <div className='min-w-0 flex-1'>
              <div className='flex items-center justify-between gap-2'>
                <p className='text-xs font-medium text-gray-500'>{kpi.label}</p>
                <span className={`px-2 py-0.5 rounded-full text-xs font-semibold shrink-0 ${kpi.badgeCls}`}>
                  {kpi.badge}
                </span>
              </div>
              <p className='text-2xl font-bold text-gray-900 mt-1 truncate'>{kpi.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* -------- Analytics Row: Revenue Donut + Appointment Status -------- */}
      <div className='grid grid-cols-1 lg:grid-cols-12 gap-5'>
        {/* Revenue Pie / Donut Chart */}
        <div className='lg:col-span-7 bg-white border border-indigo-100 rounded-2xl p-5 sm:p-6 shadow-xs space-y-5'>
          <div className='flex flex-wrap items-center justify-between gap-3'>
            <div>
              <h2 className='text-base font-semibold text-gray-900'>Revenue Breakdown</h2>
              <p className='text-xs text-gray-500 mt-0.5'>
                Total tracked:{' '}
                <strong className='text-primary'>
                  {currency}{chartTotal.toLocaleString()}
                </strong>
              </p>
            </div>

            <div className='inline-flex bg-[#F2F3FF] p-1 rounded-xl border border-indigo-100 text-xs'>
              <button
                type='button'
                onClick={() => setChartMode('speciality')}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
                  chartMode === 'speciality' ? 'bg-primary text-white shadow-xs' : 'text-gray-600 hover:text-primary'
                }`}
              >
                By Speciality
              </button>
              <button
                type='button'
                onClick={() => setChartMode('payment')}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
                  chartMode === 'payment' ? 'bg-primary text-white shadow-xs' : 'text-gray-600 hover:text-primary'
                }`}
              >
                By Payment
              </button>
            </div>
          </div>

          {activeSlices.length > 0 && chartTotal > 0 ? (
            <div className='flex flex-col sm:flex-row items-center gap-6'>
              {/* SVG Donut Chart */}
              <div className='relative w-48 h-48 shrink-0'>
                <svg viewBox='0 0 180 180' className='w-full h-full'>
                  {activeSlices.map((slice, idx) => {
                    const length = (slice.amount / chartTotal) * circumference
                    const dashArray = `${length} ${circumference - length}`
                    const dashOffset = -cumulativeOffset
                    cumulativeOffset += length
                    const isActive = idx === safeActiveIdx

                    return (
                      <circle
                        key={slice.label}
                        cx='90'
                        cy='90'
                        r={radius}
                        fill='transparent'
                        stroke={slice.color}
                        strokeWidth={isActive ? 29 : 24}
                        strokeDasharray={dashArray}
                        strokeDashoffset={dashOffset}
                        transform='rotate(-90 90 90)'
                        onMouseEnter={() => setActiveSlice(idx)}
                        onClick={() => setActiveSlice(idx)}
                        className={`cursor-pointer transition-all duration-200 ${isActive ? 'opacity-100' : 'opacity-80 hover:opacity-100'}`}
                      />
                    )
                  })}
                </svg>

                {highlightedSlice && (
                  <div className='absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-5'>
                    <p className='text-xs font-medium text-gray-400 truncate max-w-[110px]'>
                      {highlightedSlice.label}
                    </p>
                    <p className='text-lg font-bold text-gray-900'>
                      {currency}{highlightedSlice.amount.toLocaleString()}
                    </p>
                    <p className='text-xs font-semibold text-primary'>
                      {Math.round((highlightedSlice.amount / chartTotal) * 100)}% share
                    </p>
                  </div>
                )}
              </div>

              {/* Interactive Legend */}
              <div className='flex-1 w-full space-y-2'>
                {activeSlices.map((slice, idx) => {
                  const pct = Math.round((slice.amount / chartTotal) * 100)
                  const isActive = idx === safeActiveIdx
                  return (
                    <button
                      key={slice.label}
                      type='button'
                      onMouseEnter={() => setActiveSlice(idx)}
                      onClick={() => setActiveSlice(idx)}
                      className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-xs transition-all cursor-pointer ${
                        isActive
                          ? 'bg-[#F2F3FF] border border-indigo-200'
                          : 'bg-[#F8FAFF] border border-transparent hover:border-indigo-100'
                      }`}
                    >
                      <span className='flex items-center gap-2.5 min-w-0'>
                        <span
                          className='w-2.5 h-2.5 rounded-full shrink-0'
                          style={{ backgroundColor: slice.color }}
                        />
                        <span className='font-semibold text-gray-700 truncate'>{slice.label}</span>
                        <span className='text-gray-400 shrink-0'>({slice.count})</span>
                      </span>
                      <span className='font-bold text-gray-900 shrink-0 tabular-nums'>
                        {currency}{slice.amount.toLocaleString()}{' '}
                        <span className='text-gray-400 font-normal'>({pct}%)</span>
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          ) : (
            <div className='py-12 text-center text-sm text-gray-500 bg-[#F8FAFF] rounded-2xl border border-indigo-50'>
              No revenue transactions recorded yet.
            </div>
          )}
        </div>

        {/* Appointment Status & Top Department */}
        <div className='lg:col-span-5 bg-white border border-indigo-100 rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col justify-between gap-5'>
          <div className='space-y-4'>
            <div className='flex items-center justify-between gap-2'>
              <div>
                <h2 className='text-base font-semibold text-gray-900'>Appointment Status</h2>
                <p className='text-xs text-gray-500 mt-0.5'>Across {analytics.totalCount} total bookings</p>
              </div>
              <span className='px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold'>
                {analytics.completionRate}% Completed
              </span>
            </div>

            <div className='space-y-3.5 pt-1'>
              {statusBars.map((bar) => {
                const pct = analytics.totalCount > 0 ? Math.round((bar.count / analytics.totalCount) * 100) : 0
                return (
                  <div key={bar.label} className='space-y-1.5'>
                    <div className='flex items-center justify-between text-xs'>
                      <span className='font-medium text-gray-700'>{bar.label}</span>
                      <span className='font-semibold text-gray-900 tabular-nums'>
                        {bar.count} <span className='text-gray-400 font-normal'>({pct}%)</span>
                      </span>
                    </div>
                    <div className='h-2.5 rounded-full bg-[#F1F4FF] overflow-hidden'>
                      <div
                        className='h-full rounded-full transition-all duration-300'
                        style={{ width: `${pct}%`, backgroundColor: bar.color }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <div className='rounded-2xl bg-[#F2F3FF] border border-indigo-100 p-4 space-y-2 text-xs'>
            <div className='flex items-center justify-between'>
              <span className='text-gray-600'>Top Earning Department</span>
              <strong className='text-primary'>
                {analytics.topDepartment
                  ? `${analytics.topDepartment.label} (${currency}${analytics.topDepartment.amount.toLocaleString()})`
                  : '—'}
              </strong>
            </div>
            <div className='flex items-center justify-between'>
              <span className='text-gray-600'>Doctors Available Today</span>
              <strong className='text-gray-900'>
                {analytics.availableDoctors} / {doctors.length || dashData.doctors}
              </strong>
            </div>
          </div>
        </div>
      </div>

      {/* -------- Latest Bookings Table (Evenly Spaced Aligned Columns) -------- */}
      <div className='bg-white border border-indigo-100 rounded-2xl shadow-xs overflow-hidden'>
        <div className='flex items-center justify-between px-5 sm:px-6 py-4 border-b border-indigo-100 bg-[#F8FAFF]'>
          <div>
            <h2 className='text-base font-semibold text-gray-900'>Latest Bookings</h2>
            <p className='text-xs text-gray-500 mt-0.5'>
              Patient, doctor, payment status, fee, and quick actions
            </p>
          </div>
          <button
            type='button'
            onClick={() => navigate('/all-appointments')}
            className='text-xs font-semibold text-primary hover:underline cursor-pointer'
          >
            View All →
          </button>
        </div>

        {/* Column Header */}
        <div className='hidden lg:grid grid-cols-[2.4fr_1.5fr_1fr_0.8fr_1fr] items-center gap-4 px-6 py-3 border-b border-indigo-100 bg-white text-xs font-bold uppercase tracking-wider text-gray-400'>
          <p>Patient &amp; Doctor</p>
          <p>Date &amp; Time</p>
          <p className='text-center'>Payment</p>
          <p className='text-right'>Fee</p>
          <p className='text-right'>Status / Action</p>
        </div>

        <div className='divide-y divide-indigo-50'>
          {latestBookings.length > 0 ? (
            latestBookings.map((item, index) => (
              <div
                key={item._id || index}
                className='grid grid-cols-1 lg:grid-cols-[2.4fr_1.5fr_1fr_0.8fr_1fr] items-center gap-3 lg:gap-4 px-5 sm:px-6 py-3.5 hover:bg-[#F8FAFF] transition-colors'
              >
                {/* Patient & Doctor */}
                <div className='flex items-center gap-3 min-w-0'>
                  <div className='flex items-center -space-x-2.5 shrink-0'>
                    {item.userData?.image && (
                      <img
                        className='w-9 h-9 rounded-full object-cover bg-[#F2F3FF] border-2 border-white shadow-xs'
                        src={item.userData.image}
                        alt={item.userData?.name || 'Patient'}
                      />
                    )}
                    <img
                      className='w-9 h-9 rounded-full object-cover object-top bg-[#F2F3FF] border-2 border-white shadow-xs'
                      src={doctorsById[item.docId]?.image || item.docData?.image}
                      alt={item.docData?.name || 'Doctor'}
                    />
                  </div>
                  <div className='min-w-0'>
                    <p className='text-sm font-semibold text-gray-900 truncate'>
                      {item.userData?.name ? (
                        <>
                          {item.userData.name}{' '}
                          <span className='text-gray-400 font-normal'>→</span>{' '}
                          {item.docData?.name}
                        </>
                      ) : (
                        item.docData?.name
                      )}
                    </p>
                    <p className='text-xs text-gray-500 truncate'>
                      {item.docData?.speciality || 'Consultation'} · {item.visitType === 'Video Consultation' ? 'Video' : 'Clinic'}
                      {item.prescription ? ' · Rx Added' : ''}
                    </p>
                  </div>
                </div>

                {/* Date & Time */}
                <div className='text-xs text-gray-600'>
                  <span className='lg:hidden font-semibold text-gray-400 mr-1'>Slot:</span>
                  <span className='font-medium text-gray-800'>{slotDateFormat(item.slotDate)}</span>
                  <span className='text-gray-400'> · </span>
                  <span>{item.slotTime}</span>
                </div>

                {/* Payment Column (Evenly Centered) */}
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

                {/* Fee Column (Tabular Aligned) */}
                <div className='lg:text-right text-sm font-bold text-gray-900 tabular-nums'>
                  <span className='lg:hidden text-xs font-medium text-gray-400 mr-1'>Fee:</span>
                  {currency}{item.amount}
                </div>

                {/* Status / Action Column (Fixed Width Right Aligned) */}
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
            ))
          ) : (
            <div className='px-6 py-10 text-center text-sm text-gray-500'>
              No bookings yet.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default Dashboard
