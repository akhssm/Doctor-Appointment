import React, { useContext, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AppContext } from '../context/AppContext'
import axios from 'axios'
import { toast } from 'react-toastify'

const MyAppointments = () => {
  const navigate = useNavigate()
  const { backendurl, token, getDoctorsData, currencySymbol } = useContext(AppContext)

  const [appointments, setAppointments] = useState([])
  const [filter, setFilter] = useState('All')
  const [isLoading, setIsLoading] = useState(true)
  const [busyAction, setBusyAction] = useState(null)

  const months = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

  const slotDateFormat = (slotDate = '') => {
    const dateArray = slotDate.split('_')
    if (dateArray.length < 3) return slotDate
    return `${dateArray[0]} ${months[Number(dateArray[1])] || dateArray[1]} ${dateArray[2]}`
  }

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
            Track upcoming consultations, complete payments, or manage your bookings.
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
                className='bg-white border border-indigo-100 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-5'
              >
                <div className='flex flex-col sm:flex-row sm:items-center gap-4'>
                  <img
                    onClick={() => { navigate(`/appointment/${item.docId}`); scrollTo(0, 0) }}
                    className='w-24 h-24 rounded-2xl object-cover object-top bg-[#F2F3FF] border border-indigo-100 shrink-0 cursor-pointer'
                    src={item.docData?.image}
                    alt={item.docData?.name || 'Doctor'}
                  />

                  <div className='space-y-1.5'>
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
                    </div>

                    <p className='text-xs font-medium text-primary'>{item.docData?.speciality}</p>

                    <div className='flex flex-wrap gap-x-5 gap-y-1 text-xs text-gray-600 pt-1'>
                      <span>
                        <strong className='text-gray-800'>{slotDateFormat(item.slotDate)}</strong> · {item.slotTime}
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
                  </div>
                </div>

                {/* Actions / Final Status */}
                <div className='flex flex-col sm:flex-row lg:flex-col gap-2 sm:min-w-44'>
                  {!item.cancelled && !item.isCompleted && !item.payment && (
                    <>
                      <button
                        type='button'
                        disabled={Boolean(busyAction)}
                        onClick={() => payOnline(item._id)}
                        className='px-5 py-2.5 rounded-xl bg-primary hover:bg-[#4e5ef0] disabled:opacity-60 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer'
                      >
                        {isPaying ? 'Redirecting...' : `Pay Online · ${currencySymbol}${item.amount ?? item.docData?.fees}`}
                      </button>
                      <button
                        type='button'
                        disabled={Boolean(busyAction)}
                        onClick={() => cancelAppointment(item._id)}
                        className='px-5 py-2.5 rounded-xl bg-white border border-rose-200 text-rose-600 hover:bg-rose-50 disabled:opacity-60 text-xs font-semibold transition-colors cursor-pointer'
                      >
                        {isCancelling ? 'Cancelling...' : 'Cancel Appointment'}
                      </button>
                    </>
                  )}

                  {!item.cancelled && !item.isCompleted && item.payment && (
                    <span className='px-5 py-2.5 rounded-xl text-center bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold'>
                      ✓ Payment Completed
                    </span>
                  )}

                  {item.isCompleted && (
                    <>
                      <span className='px-5 py-2 rounded-xl text-center bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold'>
                        ✓ Completed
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
    </div>
  )
}

export default MyAppointments
