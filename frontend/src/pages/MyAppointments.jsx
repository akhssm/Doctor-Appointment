import React, { useContext, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AppContext } from '../context/AppContext'
import axios from 'axios'
import { toast } from 'react-toastify'
import { DAYS_OF_WEEK, buildUpcomingDays, formatSlotDate } from '../utils/slotUtils'

const escapeHtml = (value = '') =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')

const MyAppointments = () => {
  const navigate = useNavigate()
  const { backendurl, token, doctors, userData, getDoctorsData, currencySymbol } = useContext(AppContext)

  const [appointments, setAppointments] = useState([])
  const [filter, setFilter] = useState('All')
  const [isLoading, setIsLoading] = useState(true)
  const [busyAction, setBusyAction] = useState(null)

  // Reschedule modal state
  const [rescheduleTarget, setRescheduleTarget] = useState(null)
  const [rescheduleDayIdx, setRescheduleDayIdx] = useState(0)
  const [rescheduleSlotTime, setRescheduleSlotTime] = useState('')

  // Review modal state
  const [reviewTarget, setReviewTarget] = useState(null)
  const [ratingValue, setRatingValue] = useState(5)
  const [reviewComment, setReviewComment] = useState('')

  // Receipt modal state
  const [receiptTarget, setReceiptTarget] = useState(null)

  const getUserAppointments = async () => {
    try {
      const { data } = await axios.get(
        backendurl + '/api/user/appointments',
        { headers: { token } }
      )

      if (data.success) {
        setAppointments([...data.appointments].reverse())
      } else {
        toast.error(data.message)
      }
    } catch (error) {
      console.log(error)
      toast.error(error.message)
    } finally {
      setIsLoading(false)
    }
  }

  const cancelAppointment = async (appointmentId) => {
    if (busyAction) return
    setBusyAction(`cancel:${appointmentId}`)
    try {
      const { data } = await axios.post(
        backendurl + '/api/user/cancel-appointment',
        { appointmentId },
        { headers: { token } }
      )

      if (data.success) {
        toast.success(data.message)
        await getUserAppointments()
        getDoctorsData()
      } else {
        toast.error(data.message)
      }
    } catch (error) {
      console.log(error)
      toast.error(error.message)
    } finally {
      setBusyAction(null)
    }
  }

  const payOnline = async (appointmentId) => {
    if (busyAction) return
    setBusyAction(`pay:${appointmentId}`)
    try {
      const { data } = await axios.post(
        backendurl + '/api/user/payment-stripe',
        { appointmentId },
        { headers: { token } }
      )

      if (data.success) {
        window.location.href = data.url
      } else {
        toast.error(data.message)
        setBusyAction(null)
      }
    } catch (error) {
      console.log(error)
      toast.error(error.message)
      setBusyAction(null)
    }
  }

  const verifyPayment = async (appointmentId) => {
    try {
      const { data } = await axios.post(
        backendurl + '/api/user/verify-stripe',
        { appointmentId },
        { headers: { token } }
      )

      if (data.success) {
        toast.success('Payment Successful')
        window.history.replaceState({}, '', '/my-appointments')
        await getUserAppointments()
      }
    } catch (error) {
      console.log(error)
    }
  }

  const openRescheduleModal = (item) => {
    const liveDoc = doctors.find((d) => d._id === item.docId)
    const days = buildUpcomingDays(liveDoc?.slots_booked || {})
    const firstWithSlots = days.findIndex((d) => d.slots.length > 0)
    setRescheduleTarget(item)
    setRescheduleDayIdx(firstWithSlots >= 0 ? firstWithSlots : 0)
    setRescheduleSlotTime('')
  }

  const rescheduleDays = useMemo(() => {
    if (!rescheduleTarget) return []
    const liveDoc = doctors.find((d) => d._id === rescheduleTarget.docId)
    return buildUpcomingDays(liveDoc?.slots_booked || {})
  }, [rescheduleTarget, doctors])

  const submitReschedule = async () => {
    if (!rescheduleTarget || !rescheduleSlotTime || busyAction) return
    const selectedDay = rescheduleDays[rescheduleDayIdx]
    if (!selectedDay) return

    setBusyAction(`reschedule:${rescheduleTarget._id}`)
    try {
      const { data } = await axios.post(
        backendurl + '/api/user/reschedule-appointment',
        {
          appointmentId: rescheduleTarget._id,
          slotDate: selectedDay.slotDateKey,
          slotTime: rescheduleSlotTime,
        },
        { headers: { token } }
      )

      if (data.success) {
        toast.success(data.message)
        setRescheduleTarget(null)
        await getUserAppointments()
        getDoctorsData()
      } else {
        toast.error(data.message)
      }
    } catch (error) {
      console.log(error)
      toast.error(error.message)
    } finally {
      setBusyAction(null)
    }
  }

  const openReviewModal = (item) => {
    setReviewTarget(item)
    setRatingValue(5)
    setReviewComment('')
  }

  const submitReview = async () => {
    if (!reviewTarget || busyAction) return
    setBusyAction(`review:${reviewTarget._id}`)
    try {
      const { data } = await axios.post(
        backendurl + '/api/user/submit-review',
        {
          appointmentId: reviewTarget._id,
          rating: ratingValue,
          comment: reviewComment.trim(),
        },
        { headers: { token } }
      )

      if (data.success) {
        toast.success(data.message)
        setReviewTarget(null)
        await getUserAppointments()
        getDoctorsData()
      } else {
        toast.error(data.message)
      }
    } catch (error) {
      console.log(error)
      toast.error(error.message)
    } finally {
      setBusyAction(null)
    }
  }

  const printReceipt = (item) => {
    const popup = window.open('', '_blank', 'width=720,height=640')
    if (!popup) {
      return toast.info('Please allow pop-ups to print or save your receipt PDF.')
    }

    const clinicAddress = [item.docData?.address?.line1, item.docData?.address?.line2].filter(Boolean).join(', ')
    const feeText = `${currencySymbol}${item.amount ?? item.docData?.fees ?? 0}`
    const bookedDateText = item.date ? new Date(item.date).toLocaleString() : '-'

    popup.document.write(`<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Appointment Receipt - ${escapeHtml(item._id)}</title>
  <style>
    body { font-family: Arial, sans-serif; color: #1f2937; margin: 36px; line-height: 1.5; }
    .header { display: flex; justify-content: space-between; border-bottom: 2px solid #5f6fff; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 700; color: #111827; margin: 0; }
    .badge { display: inline-block; background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0; padding: 4px 12px; border-radius: 999px; font-size: 12px; font-weight: 700; }
    table { width: 100%; border-collapse: collapse; margin-top: 16px; }
    td, th { padding: 10px 8px; border-bottom: 1px solid #e5e7eb; text-align: left; font-size: 14px; }
    .total { font-size: 16px; font-weight: 700; color: #5f6fff; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <h1 class="title">Consultation Payment Receipt</h1>
      <p style="margin:4px 0 0;font-size:13px;color:#6b7280;">Receipt ID: ${escapeHtml(item._id)}</p>
    </div>
    <div><span class="badge">PAID</span></div>
  </div>
  <table>
    <tr><th>Patient</th><td>${escapeHtml(item.userData?.name || userData?.name || 'Patient')}</td></tr>
    <tr><th>Doctor</th><td>${escapeHtml(item.docData?.name || '')} (${escapeHtml(item.docData?.speciality || '')})</td></tr>
    <tr><th>Visit Type</th><td>${escapeHtml(item.visitType || 'In-Clinic')}</td></tr>
    <tr><th>Scheduled Slot</th><td>${escapeHtml(formatSlotDate(item.slotDate))} at ${escapeHtml(item.slotTime)}</td></tr>
    ${clinicAddress ? `<tr><th>Clinic Address</th><td>${escapeHtml(clinicAddress)}</td></tr>` : ''}
    <tr><th>Booked On</th><td>${escapeHtml(bookedDateText)}</td></tr>
    <tr><th>Total Paid</th><td class="total">${escapeHtml(feeText)}</td></tr>
  </table>
  <p style="margin-top:24px;font-size:12px;color:#6b7280;">Generated from your Doctor Appointment Booking Portal.</p>
</body>
</html>`)
    popup.document.close()
    popup.focus()
    popup.print()
  }

  useEffect(() => {
    if (token) {
      getUserAppointments()
    }
  }, [token])

  useEffect(() => {
    const query = new URLSearchParams(window.location.search)
    const success = query.get('success')
    const appointmentId = query.get('appointmentId')

    if (success === 'true' && appointmentId && token) {
      verifyPayment(appointmentId)
    }
  }, [token])

  const counts = useMemo(() => ({
    All: appointments.length,
    Upcoming: appointments.filter((item) => !item.cancelled && !item.isCompleted).length,
    Completed: appointments.filter((item) => item.isCompleted).length,
    Cancelled: appointments.filter((item) => item.cancelled && !item.isCompleted).length,
  }), [appointments])

  const filteredAppointments = useMemo(() => {
    return appointments.filter((item) => {
      if (filter === 'Upcoming') return !item.cancelled && !item.isCompleted
      if (filter === 'Completed') return item.isCompleted
      if (filter === 'Cancelled') return item.cancelled && !item.isCompleted
      return true
    })
  }, [appointments, filter])

  const getStatusBadge = (item) => {
    if (item.cancelled && !item.isCompleted) {
      return { label: 'Cancelled', className: 'bg-rose-50 text-rose-600 border-rose-200' }
    }
    if (item.isCompleted) {
      return { label: 'Completed', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' }
    }
    if (item.payment) {
      return { label: 'Confirmed · Paid', className: 'bg-indigo-50 text-primary border-indigo-200' }
    }
    return { label: 'Upcoming · Unpaid', className: 'bg-amber-50 text-amber-700 border-amber-200' }
  }

  const tabs = ['All', 'Upcoming', 'Completed', 'Cancelled']

  return (
    <div className='py-2 space-y-5'>
      {/* -------- Top Header & Filter Tabs -------- */}
      <div className='bg-white border border-indigo-100 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs'>
        <div>
          <h1 className='text-xl sm:text-2xl font-semibold text-gray-900'>My Appointments</h1>
          <p className='text-xs sm:text-sm text-gray-500 mt-0.5'>
            Track upcoming consultations, reschedule slots, download paid receipts, or rate completed visits.
          </p>
        </div>

        <div className='flex flex-wrap items-center gap-3'>
          <div className='flex flex-wrap gap-1.5 bg-[#F2F3FF] p-1 rounded-xl border border-indigo-100'>
            {tabs.map((tab) => (
              <button
                key={tab}
                type='button'
                onClick={() => setFilter(tab)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                  filter === tab
                    ? 'bg-primary text-white shadow-xs'
                    : 'text-gray-600 hover:text-primary'
                }`}
              >
                <span>{tab}</span>
                <span className={`px-1.5 py-0.5 rounded-full text-xs ${filter === tab ? 'bg-white/20 text-white' : 'bg-white text-gray-500'}`}>
                  {counts[tab]}
                </span>
              </button>
            ))}
          </div>

          <button
            type='button'
            onClick={() => { navigate('/doctors'); scrollTo(0, 0) }}
            className='px-4 py-2 rounded-xl bg-primary hover:bg-[#4e5ef0] text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer'
          >
            + Book Doctor
          </button>
        </div>
      </div>

      {/* -------- Appointments List -------- */}
      {isLoading ? (
        <div className='bg-white border border-indigo-100 rounded-2xl p-10 text-center text-sm text-gray-500 shadow-xs'>
          Loading your appointments...
        </div>
      ) : filteredAppointments.length > 0 ? (
        <div className='space-y-4'>
          {filteredAppointments.map((item) => {
            const status = getStatusBadge(item)
            const isPaying = busyAction === `pay:${item._id}`
            const isCancelling = busyAction === `cancel:${item._id}`

            return (
              <div
                key={item._id}
                className='bg-white border border-indigo-100 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-5'
              >
                <div className='flex flex-col sm:flex-row sm:items-start gap-4 flex-1'>
                  <img
                    onClick={() => { navigate(`/appointment/${item.docId}`); scrollTo(0, 0) }}
                    className='w-24 h-24 rounded-2xl object-cover object-top bg-[#F2F3FF] border border-indigo-100 shrink-0 cursor-pointer'
                    src={item.docData?.image}
                    alt={item.docData?.name || 'Doctor'}
                  />

                  <div className='space-y-1.5 flex-1'>
                    <div className='flex flex-wrap items-center gap-2'>
                      <h2
                        onClick={() => { navigate(`/appointment/${item.docId}`); scrollTo(0, 0) }}
                        className='text-base font-semibold text-gray-900 hover:text-primary transition-colors cursor-pointer'
                      >
                        {item.docData?.name}
                      </h2>
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${status.className}`}>
                        {status.label}
                      </span>
                      <span className='px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#F8FAFF] text-gray-600 border border-indigo-100'>
                        {item.visitType || 'In-Clinic'}
                      </span>
                      {item.rating && (
                        <span className='px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200'>
                          ★ Rated {item.rating}/5
                        </span>
                      )}
                    </div>

                    <p className='text-xs font-medium text-primary'>{item.docData?.speciality}</p>

                    <div className='flex flex-wrap gap-x-5 gap-y-1 text-xs text-gray-600 pt-1'>
                      <span>
                        <strong className='text-gray-800'>{formatSlotDate(item.slotDate)}</strong> · {item.slotTime}
                      </span>
                      <span>
                        Fee: <strong className='text-gray-900'>{currencySymbol}{item.amount ?? item.docData?.fees}</strong>
                      </span>
                    </div>

                    {(item.docData?.address?.line1 || item.docData?.address?.line2) && (
                      <p className='text-xs text-gray-400'>
                        {[item.docData.address.line1, item.docData.address.line2].filter(Boolean).join(', ')}
                      </p>
                    )}

                    {item.symptoms && (
                      <p className='text-xs text-gray-600 bg-[#F8FAFF] border border-indigo-50 rounded-xl px-3 py-2 mt-1.5'>
                        <strong className='text-gray-700'>Visit Notes:</strong> {item.symptoms}
                      </p>
                    )}

                    {item.prescription && (
                      <div className='text-xs text-emerald-900 bg-emerald-50/70 border border-emerald-200 rounded-xl px-3 py-2 mt-1.5 space-y-1'>
                        <p className='font-semibold'>Consultation Summary / Prescription</p>
                        {item.prescription.notes && <p>{item.prescription.notes}</p>}
                        {item.prescription.medications && <p><strong>Rx:</strong> {item.prescription.medications}</p>}
                        {item.prescription.followUpDate && <p><strong>Follow-up:</strong> {item.prescription.followUpDate}</p>}
                      </div>
                    )}
                  </div>
                </div>

                {/* Actions / Final Status */}
                <div className='flex flex-col sm:flex-row sm:flex-wrap lg:flex-col gap-2 w-full lg:w-auto lg:min-w-44 shrink-0'>
                  {!item.cancelled && !item.isCompleted && !item.payment && (
                    <>
                      <button
                        type='button'
                        disabled={Boolean(busyAction)}
                        onClick={() => payOnline(item._id)}
                        className='px-5 py-2 rounded-xl bg-primary hover:bg-[#4e5ef0] disabled:opacity-60 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer'
                      >
                        {isPaying ? 'Redirecting...' : `Pay Online · ${currencySymbol}${item.amount ?? item.docData?.fees}`}
                      </button>
                      <button
                        type='button'
                        disabled={Boolean(busyAction)}
                        onClick={() => openRescheduleModal(item)}
                        className='px-5 py-2 rounded-xl bg-[#F2F3FF] hover:bg-indigo-100 disabled:opacity-60 text-primary text-xs font-semibold transition-colors cursor-pointer'
                      >
                        Reschedule Slot
                      </button>
                      <button
                        type='button'
                        disabled={Boolean(busyAction)}
                        onClick={() => cancelAppointment(item._id)}
                        className='px-5 py-2 rounded-xl bg-white border border-rose-200 text-rose-600 hover:bg-rose-50 disabled:opacity-60 text-xs font-semibold transition-colors cursor-pointer'
                      >
                        {isCancelling ? 'Cancelling...' : 'Cancel Appointment'}
                      </button>
                    </>
                  )}

                  {!item.cancelled && !item.isCompleted && item.payment && (
                    <>
                      <span className='px-5 py-2 rounded-xl text-center bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold'>
                        ✓ Payment Completed
                      </span>
                      <button
                        type='button'
                        disabled={Boolean(busyAction)}
                        onClick={() => openRescheduleModal(item)}
                        className='px-5 py-2 rounded-xl bg-[#F2F3FF] hover:bg-indigo-100 text-primary text-xs font-semibold transition-colors cursor-pointer'
                      >
                        Reschedule Slot
                      </button>
                      <button
                        type='button'
                        onClick={() => setReceiptTarget(item)}
                        className='px-5 py-2 rounded-xl bg-white border border-indigo-200 text-gray-700 hover:bg-[#F8FAFF] text-xs font-semibold transition-colors cursor-pointer'
                      >
                        View Receipt
                      </button>
                    </>
                  )}

                  {item.isCompleted && (
                    <>
                      {!item.rating && (
                        <button
                          type='button'
                          onClick={() => openReviewModal(item)}
                          className='px-5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 text-xs font-semibold transition-colors cursor-pointer'
                        >
                          ★ Rate &amp; Review
                        </button>
                      )}
                      {item.payment && (
                        <button
                          type='button'
                          onClick={() => setReceiptTarget(item)}
                          className='px-5 py-2 rounded-xl bg-white border border-indigo-200 text-gray-700 hover:bg-[#F8FAFF] text-xs font-semibold transition-colors cursor-pointer'
                        >
                          View Receipt
                        </button>
                      )}
                      <button
                        type='button'
                        onClick={() => { navigate(`/appointment/${item.docId}`); scrollTo(0, 0) }}
                        className='px-5 py-2 rounded-xl bg-[#F2F3FF] hover:bg-primary text-primary hover:text-white text-xs font-semibold transition-colors cursor-pointer'
                      >
                        Book Again →
                      </button>
                    </>
                  )}

                  {item.cancelled && !item.isCompleted && (
                    <>
                      <span className='px-5 py-2 rounded-xl text-center bg-rose-50 text-rose-600 border border-rose-200 text-xs font-semibold'>
                        Appointment Cancelled
                      </span>
                      <button
                        type='button'
                        onClick={() => { navigate(`/appointment/${item.docId}`); scrollTo(0, 0) }}
                        className='px-5 py-2 rounded-xl bg-[#F2F3FF] hover:bg-primary text-primary hover:text-white text-xs font-semibold transition-colors cursor-pointer'
                      >
                        Book Again →
                      </button>
                    </>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <div className='bg-white border border-indigo-100 rounded-2xl p-10 text-center space-y-3 shadow-xs'>
          <p className='text-base font-semibold text-gray-800'>
            {appointments.length === 0 ? 'No appointments booked yet' : `No ${filter.toLowerCase()} appointments`}
          </p>
          <p className='text-sm text-gray-500'>
            {appointments.length === 0
              ? 'Browse our verified specialists to schedule your first consultation.'
              : 'Switch to another tab or book a new appointment.'}
          </p>
          <button
            type='button'
            onClick={() => appointments.length === 0 ? navigate('/doctors') : setFilter('All')}
            className='px-6 py-2.5 rounded-full bg-primary text-white text-xs font-semibold cursor-pointer hover:opacity-95'
          >
            {appointments.length === 0 ? 'Browse Doctors →' : 'Show All Appointments'}
          </button>
        </div>
      )}

      {/* -------- Reschedule Modal -------- */}
      {rescheduleTarget && (
        <div className='fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4'>
          <div className='bg-white border border-indigo-100 rounded-3xl max-w-2xl w-full p-6 shadow-xl space-y-5 max-h-[90vh] overflow-y-auto'>
            <div className='flex items-start justify-between gap-4 border-b border-indigo-50 pb-3'>
              <div>
                <h2 className='text-lg font-semibold text-gray-900'>Reschedule Appointment</h2>
                <p className='text-xs text-gray-500 mt-0.5'>
                  {rescheduleTarget.docData?.name} · Current: {formatSlotDate(rescheduleTarget.slotDate)} at {rescheduleTarget.slotTime}
                </p>
              </div>
              <button
                type='button'
                onClick={() => setRescheduleTarget(null)}
                className='text-gray-400 hover:text-gray-700 text-lg font-bold cursor-pointer'
              >
                ×
              </button>
            </div>

            <div className='space-y-3'>
              <p className='text-xs font-bold uppercase tracking-wider text-primary'>Select New Date</p>
              <div className='grid grid-cols-4 sm:grid-cols-7 gap-2'>
                {rescheduleDays.map((day, idx) => (
                  <button
                    key={idx}
                    type='button'
                    onClick={() => { setRescheduleDayIdx(idx); setRescheduleSlotTime('') }}
                    className={`py-2 px-1.5 rounded-xl border text-center cursor-pointer transition-all ${
                      rescheduleDayIdx === idx
                        ? 'bg-primary text-white border-primary'
                        : day.slots.length > 0
                          ? 'bg-[#F8FAFF] border-indigo-100 text-gray-700 hover:bg-[#EEF2FF]'
                          : 'bg-gray-50 border-gray-200 text-gray-400'
                    }`}
                  >
                    <p className='text-[11px] font-medium'>{DAYS_OF_WEEK[day.dateObj.getDay()]}</p>
                    <p className='text-sm font-bold'>{day.dateObj.getDate()}</p>
                  </button>
                ))}
              </div>
            </div>

            <div className='space-y-3'>
              <p className='text-xs font-bold uppercase tracking-wider text-primary'>Select New Time Slot</p>
              {rescheduleDays[rescheduleDayIdx]?.slots.length > 0 ? (
                <div className='grid grid-cols-2 sm:grid-cols-4 gap-2 max-h-52 overflow-y-auto pr-1'>
                  {rescheduleDays[rescheduleDayIdx].slots.map((slot, idx) => (
                    <button
                      key={idx}
                      type='button'
                      onClick={() => setRescheduleSlotTime(slot.time)}
                      className={`py-2 px-2 rounded-xl border text-xs font-semibold cursor-pointer transition-all ${
                        rescheduleSlotTime === slot.time
                          ? 'bg-primary text-white border-primary'
                          : 'bg-[#F8FAFF] border-indigo-100 text-gray-700 hover:border-primary/40'
                      }`}
                    >
                      {slot.time.toLowerCase()}
                    </button>
                  ))}
                </div>
              ) : (
                <p className='text-xs text-gray-500 py-4 text-center bg-[#F8FAFF] rounded-xl'>
                  No open slots on this date. Pick another day above.
                </p>
              )}
            </div>

            <div className='flex items-center justify-end gap-2.5 pt-2 border-t border-indigo-50'>
              <button
                type='button'
                onClick={() => setRescheduleTarget(null)}
                className='px-5 py-2 rounded-full border border-indigo-200 text-xs font-semibold text-gray-600 cursor-pointer hover:bg-gray-50'
              >
                Cancel
              </button>
              <button
                type='button'
                disabled={!rescheduleSlotTime || Boolean(busyAction)}
                onClick={submitReschedule}
                className='px-6 py-2 rounded-full bg-primary hover:bg-[#4e5ef0] disabled:opacity-50 text-white text-xs font-semibold cursor-pointer'
              >
                {busyAction === `reschedule:${rescheduleTarget._id}` ? 'Updating...' : 'Confirm New Slot'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* -------- Verified Review Modal -------- */}
      {reviewTarget && (
        <div className='fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4'>
          <div className='bg-white border border-indigo-100 rounded-3xl max-w-md w-full p-6 shadow-xl space-y-5'>
            <div className='flex items-start justify-between gap-3 border-b border-indigo-50 pb-3'>
              <div>
                <h2 className='text-lg font-semibold text-gray-900'>Rate Your Consultation</h2>
                <p className='text-xs text-gray-500 mt-0.5'>
                  {reviewTarget.docData?.name} · {reviewTarget.docData?.speciality}
                </p>
              </div>
              <button
                type='button'
                onClick={() => setReviewTarget(null)}
                className='text-gray-400 hover:text-gray-700 text-lg font-bold cursor-pointer'
              >
                ×
              </button>
            </div>

            <div className='space-y-2'>
              <p className='text-xs font-bold uppercase tracking-wider text-gray-600'>Star Rating</p>
              <div className='flex items-center gap-2'>
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type='button'
                    onClick={() => setRatingValue(star)}
                    className={`w-10 h-10 rounded-xl border text-lg cursor-pointer transition-all ${
                      star <= ratingValue
                        ? 'bg-amber-50 border-amber-300 text-amber-500'
                        : 'bg-[#F8FAFF] border-indigo-100 text-gray-300'
                    }`}
                  >
                    ★
                  </button>
                ))}
                <span className='text-xs font-semibold text-gray-600 ml-1'>{ratingValue}/5</span>
              </div>
            </div>

            <div className='space-y-1.5'>
              <p className='text-xs font-bold uppercase tracking-wider text-gray-600'>
                Feedback <span className='font-normal text-gray-400 normal-case'>(Optional)</span>
              </p>
              <textarea
                rows={3}
                maxLength={500}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder='How was the consultation, communication, and wait time?'
                className='w-full rounded-xl border border-indigo-100 bg-[#F8FAFF] px-3.5 py-2.5 text-xs sm:text-sm text-gray-800 focus:bg-white focus:outline-none focus:border-primary resize-none'
              />
            </div>

            <div className='flex items-center justify-end gap-2.5 pt-2 border-t border-indigo-50'>
              <button
                type='button'
                onClick={() => setReviewTarget(null)}
                className='px-5 py-2 rounded-full border border-indigo-200 text-xs font-semibold text-gray-600 cursor-pointer hover:bg-gray-50'
              >
                Cancel
              </button>
              <button
                type='button'
                disabled={Boolean(busyAction)}
                onClick={submitReview}
                className='px-6 py-2 rounded-full bg-primary hover:bg-[#4e5ef0] disabled:opacity-50 text-white text-xs font-semibold cursor-pointer'
              >
                {busyAction === `review:${reviewTarget._id}` ? 'Submitting...' : 'Submit Review'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* -------- Paid Receipt Modal -------- */}
      {receiptTarget && (
        <div className='fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4'>
          <div className='bg-white border border-indigo-100 rounded-3xl max-w-md w-full p-6 shadow-xl space-y-5'>
            <div className='flex items-start justify-between gap-3 border-b border-indigo-100 pb-4'>
              <div>
                <span className='inline-block px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold uppercase'>
                  Paid Receipt
                </span>
                <h2 className='text-lg font-semibold text-gray-900 mt-1.5'>Payment Summary</h2>
                <p className='text-[11px] text-gray-400 break-all'>ID: {receiptTarget._id}</p>
              </div>
              <button
                type='button'
                onClick={() => setReceiptTarget(null)}
                className='text-gray-400 hover:text-gray-700 text-lg font-bold cursor-pointer'
              >
                ×
              </button>
            </div>

            <div className='space-y-2.5 text-xs sm:text-sm'>
              <div className='flex justify-between gap-3 py-1.5 border-b border-indigo-50'>
                <span className='text-gray-500'>Patient</span>
                <span className='font-semibold text-gray-900'>{receiptTarget.userData?.name || userData?.name}</span>
              </div>
              <div className='flex justify-between gap-3 py-1.5 border-b border-indigo-50'>
                <span className='text-gray-500'>Doctor</span>
                <span className='font-semibold text-gray-900'>{receiptTarget.docData?.name}</span>
              </div>
              <div className='flex justify-between gap-3 py-1.5 border-b border-indigo-50'>
                <span className='text-gray-500'>Speciality</span>
                <span className='font-medium text-primary'>{receiptTarget.docData?.speciality}</span>
              </div>
              <div className='flex justify-between gap-3 py-1.5 border-b border-indigo-50'>
                <span className='text-gray-500'>Scheduled Slot</span>
                <span className='font-medium text-gray-800'>{formatSlotDate(receiptTarget.slotDate)} · {receiptTarget.slotTime}</span>
              </div>
              <div className='flex justify-between gap-3 py-1.5 border-b border-indigo-50'>
                <span className='text-gray-500'>Visit Type</span>
                <span className='font-medium text-gray-800'>{receiptTarget.visitType || 'In-Clinic'}</span>
              </div>
              <div className='flex justify-between gap-3 pt-2 text-base'>
                <span className='font-semibold text-gray-900'>Amount Paid</span>
                <span className='font-bold text-primary'>{currencySymbol}{receiptTarget.amount ?? receiptTarget.docData?.fees}</span>
              </div>
            </div>

            <div className='flex items-center justify-end gap-2.5 pt-2 border-t border-indigo-50'>
              <button
                type='button'
                onClick={() => setReceiptTarget(null)}
                className='px-5 py-2 rounded-full border border-indigo-200 text-xs font-semibold text-gray-600 cursor-pointer hover:bg-gray-50'
              >
                Close
              </button>
              <button
                type='button'
                onClick={() => printReceipt(receiptTarget)}
                className='px-6 py-2 rounded-full bg-primary hover:bg-[#4e5ef0] text-white text-xs font-semibold cursor-pointer'
              >
                Print / Save PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default MyAppointments
