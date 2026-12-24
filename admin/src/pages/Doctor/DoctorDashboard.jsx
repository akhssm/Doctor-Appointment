import React, { useContext, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { toast } from 'react-toastify'
import { DoctorContext } from '../../context/DoctorContext'
import { AppContext } from '../../context/AppContext'
import { assets } from '../../assets/assets'

const DoctorDashboard = () => {
  const navigate = useNavigate()
  const {
    dToken,
    backendUrl,
    dashData,
    getDashData,
    appointments,
    getAppointments,
    profileData,
    getProfileData,
    completeAppointment,
    cancelAppointment,
  } = useContext(DoctorContext)
  const { currency, slotDateFormat } = useContext(AppContext)

  const [activeSlice, setActiveSlice] = useState(0)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [isTogglingAvail, setIsTogglingAvail] = useState(false)

  useEffect(() => {
    if (dToken) {
      getDashData()
      getAppointments()
      getProfileData()
    }
  }, [dToken])

  const refreshAll = async () => {
    if (!dToken || isRefreshing) return
    setIsRefreshing(true)
    try {
      await Promise.all([getDashData(), getAppointments(), getProfileData()])
    } finally {
      setIsRefreshing(false)
    }
  }

  const toggleAvailability = async () => {
    if (!profileData || isTogglingAvail) return
    setIsTogglingAvail(true)
    try {
      const formData = new FormData()
      formData.append('fees', profileData.fees)
      formData.append('address', JSON.stringify(profileData.address || {}))
      formData.append('available', String(!profileData.available))

      const { data } = await axios.post(backendUrl + '/api/doctor/update-profile', formData, {
        headers: { dToken },
      })

      if (data.success) {
        toast.success(!profileData.available ? 'Marked as Available' : 'Marked as Unavailable')
        await getProfileData()
      } else {
        toast.error(data.message)
      }
    } catch (error) {
      toast.error(error.message)
    } finally {
      setIsTogglingAvail(false)
    }
  }

  const analytics = useMemo(() => {
    const totalCount = appointments.length
    const completedCount = appointments.filter((i) => i.isCompleted).length
    const cancelledCount = appointments.filter((i) => i.cancelled && !i.isCompleted).length
    const upcomingCount = appointments.filter((i) => !i.cancelled && !i.isCompleted).length
    const onlinePaidCount = appointments.filter((i) => i.payment && !i.cancelled).length

    const onlinePaidAmount = appointments.reduce(
      (sum, i) => sum + (!i.cancelled && i.payment ? Number(i.amount || 0) : 0),
      0
    )
    const cashCompletedAmount = appointments.reduce(
      (sum, i) => sum + (i.isCompleted && !i.payment ? Number(i.amount || 0) : 0),
      0
    )
    const pendingAmount = appointments.reduce(
      (sum, i) => sum + (!i.cancelled && !i.isCompleted && !i.payment ? Number(i.amount || 0) : 0),
      0
    )

    const slices = [
      { label: 'Online Paid', amount: onlinePaidAmount, count: onlinePaidCount, color: '#5f6fff' },
      {
        label: 'Completed (Cash)',
        amount: cashCompletedAmount,
        count: appointments.filter((i) => i.isCompleted && !i.payment).length,
        color: '#10b981',
      },
      {
        label: 'Pending Unpaid',
        amount: pendingAmount,
        count: appointments.filter((i) => !i.cancelled && !i.isCompleted && !i.payment).length,
        color: '#f59e0b',
      },
    ].filter((s) => s.amount > 0)

    const completionRate = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0

    return {
      totalCount,
      completedCount,
      cancelledCount,
      upcomingCount,
      onlinePaidCount,
      slices,
      completionRate,
    }
  }, [appointments])

  if (!dashData) {
    return (
      <div className='bg-white border border-indigo-100 rounded-2xl p-10 text-center text-sm text-gray-500 shadow-xs'>
        Loading doctor dashboard...
      </div>
    )
  }

  const chartTotal = analytics.slices.reduce((sum, s) => sum + s.amount, 0)
  const safeSliceIdx = activeSlice < analytics.slices.length ? activeSlice : 0
  const highlightedSlice = analytics.slices[safeSliceIdx]

  const latestBookings = appointments.length > 0
    ? [...appointments].reverse().slice(0, 6)
    : [...(dashData.latestAppointments || [])]

  const kpis = [
    {
      label: 'My Earnings',
      value: `${currency}${Number(dashData.earnings ?? 0).toLocaleString()}`,
      badge: `${analytics.onlinePaidCount} online paid`,
      badgeCls: 'bg-emerald-50 text-emerald-700',
      icon: assets.earning_icon,
    },
    {
      label: 'Appointments',
      value: dashData.appointments,
      badge: `${analytics.upcomingCount} upcoming`,
      badgeCls: 'bg-[#EEF2FF] text-primary',
      icon: assets.appointments_icon,
    },
    {
      label: 'Patients',
      value: dashData.patients,
      badge: 'Unique patients',
      badgeCls: 'bg-violet-50 text-violet-700',
      icon: assets.patients_icon,
    },
    {
      label: 'Completion Rate',
      value: `${analytics.completionRate}%`,
      badge: `${analytics.completedCount} completed`,
      badgeCls: 'bg-sky-50 text-sky-700',
      icon: assets.appointments_icon,
    },
  ]

  const statusBars = [
    { label: 'Completed', count: analytics.completedCount, color: '#10b981' },
    { label: 'Upcoming', count: analytics.upcomingCount, color: '#5f6fff' },
    { label: 'Cancelled', count: analytics.cancelledCount, color: '#f43f5e' },
  ]

  const radius = 60
  const circumference = 2 * Math.PI * radius
  let cumulativeOffset = 0

  return (
    <div className='w-full space-y-6'>
      {/* -------- Welcome Header & Quick Availability -------- */}
      <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-3'>
        <div>
          <div className='flex flex-wrap items-center gap-2.5'>
            <h1 className='text-xl sm:text-2xl font-semibold text-gray-900'>
              {profileData?.name ? `Welcome, ${profileData.name}` : 'Doctor Dashboard'}
            </h1>
            {Number(profileData?.reviewCount) > 0 && (
              <span className='px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-xs font-semibold'>
                ★ {Number(profileData.averageRating).toFixed(1)} ({profileData.reviewCount})
              </span>
            )}
          </div>
          <p className='text-xs sm:text-sm text-gray-500 mt-0.5'>
            {profileData?.speciality ? `${profileData.speciality} · ` : ''}
            Overview of your earnings and patient schedule
          </p>
        </div>

        <div className='flex flex-wrap items-center gap-2.5'>
          {profileData && (
            <button
              type='button'
              disabled={isTogglingAvail}
              onClick={toggleAvailability}
              className='inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-white border border-indigo-100 text-gray-700 shadow-xs cursor-pointer disabled:opacity-60'
            >
              <span
                className={`w-8 h-4.5 rounded-full p-0.5 flex items-center transition-colors ${
                  profileData.available ? 'bg-emerald-500 justify-end' : 'bg-gray-300 justify-start'
                }`}
              >
                <span className='w-3.5 h-3.5 rounded-full bg-white shadow-xs' />
              </span>
              <span className='text-xs font-semibold'>
                {isTogglingAvail
                  ? 'Updating...'
                  : profileData.available
                    ? 'Available for Booking'
                    : 'Unavailable'}
              </span>
            </button>
          )}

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

      {/* -------- Earnings Donut & Appointment Summary -------- */}
      <div className='grid grid-cols-1 lg:grid-cols-12 gap-5'>
        {/* Earnings Donut Chart */}
        <div className='lg:col-span-7 bg-white border border-indigo-100 rounded-2xl p-5 sm:p-6 shadow-xs space-y-5'>
          <div>
            <h2 className='text-base font-semibold text-gray-900'>Earnings Breakdown</h2>
            <p className='text-xs text-gray-500 mt-0.5'>
              Total tracked:{' '}
              <strong className='text-primary'>
                {currency}{chartTotal.toLocaleString()}
              </strong>
            </p>
          </div>

          {analytics.slices.length > 0 && chartTotal > 0 ? (
            <div className='flex flex-col sm:flex-row items-center gap-6'>
              <div className='relative w-44 h-44 shrink-0'>
                <svg viewBox='0 0 180 180' className='w-full h-full'>
                  {analytics.slices.map((slice, idx) => {
                    const length = (slice.amount / chartTotal) * circumference
                    const dashArray = `${length} ${circumference - length}`
                    const dashOffset = -cumulativeOffset
                    cumulativeOffset += length
                    const isActive = idx === safeSliceIdx

                    return (
                      <circle
                        key={slice.label}
                        cx='90'
                        cy='90'
                        r={radius}
                        fill='transparent'
                        stroke={slice.color}
                        strokeWidth={isActive ? 28 : 23}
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
                  <div className='absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-4'>
                    <p className='text-xs font-medium text-gray-400 truncate max-w-[100px]'>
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

              <div className='flex-1 w-full space-y-2'>
                {analytics.slices.map((slice, idx) => {
                  const pct = Math.round((slice.amount / chartTotal) * 100)
                  const isActive = idx === safeSliceIdx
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
              No appointment earnings recorded yet.
            </div>
          )}
        </div>

        {/* Appointment Summary */}
        <div className='lg:col-span-5 bg-white border border-indigo-100 rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col justify-between gap-5'>
          <div className='space-y-4'>
            <div className='flex items-center justify-between gap-2'>
              <div>
                <h2 className='text-base font-semibold text-gray-900'>Appointment Summary</h2>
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

          <div className='rounded-2xl bg-[#F2F3FF] border border-indigo-100 p-4 flex items-center justify-between text-xs'>
            <span className='text-gray-600'>Current Consultation Fee</span>
            <strong className='text-primary text-sm'>
              {currency}{profileData?.fees ?? 0} / visit
            </strong>
          </div>
        </div>
      </div>

      {/* -------- Evenly Spaced Latest Bookings Table -------- */}
      <div className='bg-white border border-indigo-100 rounded-2xl shadow-xs overflow-hidden'>
        <div className='flex items-center justify-between px-5 sm:px-6 py-4 border-b border-indigo-100 bg-[#F8FAFF]'>
          <div>
            <h2 className='text-base font-semibold text-gray-900'>Latest Bookings</h2>
            <p className='text-xs text-gray-500 mt-0.5'>
              Review patients and mark consultations complete or cancel
            </p>
          </div>
          <button
            type='button'
            onClick={() => navigate('/doctor-appointments')}
            className='text-xs font-semibold text-primary hover:underline cursor-pointer'
          >
            View All →
          </button>
        </div>

        <div className='hidden lg:grid grid-cols-[2fr_1.6fr_0.9fr_0.7fr_1.4fr] items-center gap-4 px-6 py-3 border-b border-indigo-100 bg-white text-xs font-bold uppercase tracking-wider text-gray-400'>
          <p>Patient</p>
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
                className='grid grid-cols-1 lg:grid-cols-[2fr_1.6fr_0.9fr_0.7fr_1.4fr] items-center gap-3 lg:gap-4 px-5 sm:px-6 py-3.5 hover:bg-[#F8FAFF] transition-colors text-xs sm:text-sm'
              >
                {/* Patient */}
                <div className='flex items-center gap-3 min-w-0'>
                  <img
                    className='w-9 h-9 rounded-full object-cover bg-[#F2F3FF] border border-indigo-100 shrink-0'
                    src={item.userData?.image}
                    alt={item.userData?.name || 'Patient'}
                  />
                  <div className='min-w-0'>
                    <div className='flex items-center gap-1.5'>
                      <span className='font-semibold text-gray-900 truncate'>{item.userData?.name}</span>
                      <span className='px-1.5 py-0.5 rounded-md bg-[#F2F3FF] text-primary text-[10px] font-semibold shrink-0'>
                        {item.visitType === 'Video Consultation' ? 'Video' : 'Clinic'}
                      </span>
                    </div>
                    {item.symptoms && (
                      <p className='text-[11px] text-gray-400 truncate'>{item.symptoms}</p>
                    )}
                  </div>
                </div>

                {/* Date & Time */}
                <div className='text-xs text-gray-600'>
                  <span className='lg:hidden font-semibold text-gray-400 mr-1'>Slot:</span>
                  <span className='font-medium text-gray-800'>{slotDateFormat(item.slotDate)}</span>
                  <span className='text-gray-400'> · </span>
                  <span>{item.slotTime}</span>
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
                    {item.payment ? 'Online' : 'Cash'}
                  </span>
                </div>

                {/* Fee */}
                <div className='lg:text-right text-sm font-bold text-gray-900 tabular-nums'>
                  <span className='lg:hidden text-xs font-medium text-gray-400 mr-1'>Fee:</span>
                  {currency}{item.amount}
                </div>

                {/* Status / Action */}
                <div className='flex lg:justify-end gap-2'>
                  {item.cancelled ? (
                    <span className='inline-flex items-center justify-center min-w-24 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-600 border border-rose-200'>
                      Cancelled
                    </span>
                  ) : item.isCompleted ? (
                    <span className='inline-flex items-center justify-center min-w-24 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200'>
                      Completed
                    </span>
                  ) : (
                    <>
                      <button
                        type='button'
                        onClick={() => cancelAppointment(item._id)}
                        className='px-3 py-1 rounded-full bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 text-xs font-semibold transition-colors cursor-pointer'
                      >
                        Cancel
                      </button>
                      <button
                        type='button'
                        onClick={() => completeAppointment(item._id)}
                        className='px-3 py-1 rounded-full bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white border border-emerald-200 text-xs font-semibold transition-colors cursor-pointer'
                      >
                        Complete
                      </button>
                    </>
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

export default DoctorDashboard
