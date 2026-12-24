import React, { useContext, useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AppContext } from '../context/AppContext'
import { assets } from '../assets/assets'
import RelatedDoctors from '../components/RelatedDoctors'
import { toast } from 'react-toastify'
import axios from 'axios'

const Appointment = () => {
  const { docId } = useParams()
  const { doctors, currencySymbol, backendurl, token, getDoctorsData } = useContext(AppContext)
  const daysOfWeek = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT']

  const navigate = useNavigate()

  const [docInfo, setDocInfo] = useState(null)
  const [docSlots, setDocSlots] = useState([])
  const [slotIndex, setSlotIndex] = useState(0)
  const [slotTime, setSlotTime] = useState('')
  const [isBooking, setIsBooking] = useState(false)

  useEffect(() => {
    const found = doctors.find((doc) => doc._id === docId) || null
    setDocInfo(found)
    setSlotTime('')
  }, [doctors, docId])

  useEffect(() => {
    if (!docInfo) return

    const today = new Date()
    const days = []

    for (let i = 0; i < 7; i++) {
      const dayBase = new Date(today)
      dayBase.setDate(today.getDate() + i)
      dayBase.setHours(0, 0, 0, 0)

      const currentDate = new Date(today)
      currentDate.setDate(today.getDate() + i)

      const endTime = new Date(today)
      endTime.setDate(today.getDate() + i)
      endTime.setHours(21, 0, 0, 0)

      if (i === 0) {
        currentDate.setHours(currentDate.getHours() > 10 ? currentDate.getHours() + 1 : 10)
        currentDate.setMinutes(currentDate.getMinutes() > 30 ? 30 : 0, 0, 0)
      } else {
        currentDate.setHours(10, 0, 0, 0)
      }

      const timeSlots = []
      const bookedMap = docInfo.slots_booked || {}

      while (currentDate < endTime) {
        const formattedTime = currentDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        const day = currentDate.getDate()
        const month = currentDate.getMonth() + 1
        const year = currentDate.getFullYear()
        const slotDate = `${day}_${month}_${year}`

        const isBooked = bookedMap[slotDate] && bookedMap[slotDate].includes(formattedTime)
        if (!isBooked) {
          timeSlots.push({
            datetime: new Date(currentDate),
            time: formattedTime,
          })
        }

        currentDate.setMinutes(currentDate.getMinutes() + 30)
      }

      days.push({ dateObj: dayBase, slots: timeSlots })
    }

    setDocSlots(days)
    const firstAvailableDay = days.findIndex((d) => d.slots.length > 0)
    setSlotIndex(firstAvailableDay >= 0 ? firstAvailableDay : 0)
    setSlotTime('')
  }, [docInfo])

  const selectedDay = docSlots[slotIndex]

  const groupedSlots = useMemo(() => {
    const slots = selectedDay?.slots || []
    return [
      { title: 'Morning', items: slots.filter((s) => s.datetime.getHours() < 12) },
      { title: 'Afternoon', items: slots.filter((s) => s.datetime.getHours() >= 12 && s.datetime.getHours() < 17) },
      { title: 'Evening', items: slots.filter((s) => s.datetime.getHours() >= 17) },
    ]
  }, [selectedDay])

  const handleSelectDay = (idx) => {
    setSlotIndex(idx)
    setSlotTime('')
  }

  const bookAppointment = async () => {
    if (isBooking) return

    if (!token) {
      toast.warn('Login to book appointment')
      return navigate('/login')
    }

    if (!docInfo?.available) {
      return toast.error('This doctor is currently unavailable.')
    }

    if (!selectedDay || !slotTime) {
      return toast.warn('Please select a date and time slot first.')
    }

    setIsBooking(true)
    try {
      const date = selectedDay.dateObj
      const slotDate = `${date.getDate()}_${date.getMonth() + 1}_${date.getFullYear()}`

      const { data } = await axios.post(
        backendurl + '/api/user/book-appointment',
        { docId, slotDate, slotTime },
        { headers: { token } }
      )

      if (data.success) {
        toast.success(data.message)
        getDoctorsData()
        navigate('/my-appointments')
        scrollTo(0, 0)
      } else {
        toast.error(data.message)
      }
    } catch (error) {
      console.log(error)
      toast.error(error.message)
    } finally {
      setIsBooking(false)
    }
  }

  if (!docInfo) {
    return (
      <div className='bg-white border border-indigo-100 rounded-2xl p-10 text-center text-sm text-gray-500 shadow-xs'>
        Loading doctor details...
      </div>
    )
  }

  const formattedSelectedDate = selectedDay
    ? selectedDay.dateObj.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short' })
    : ''

  return (
    <div className='space-y-6 py-2'>
      {/* ---------- Doctor Details Card ---------- */}
      <div className='bg-white border border-indigo-100 rounded-3xl p-5 sm:p-7 shadow-xs grid grid-cols-1 md:grid-cols-12 gap-6 items-center'>
        <div className='md:col-span-3'>
          <div className='relative rounded-2xl overflow-hidden bg-[#F2F3FF] border border-indigo-100'>
            <img
              className='w-full aspect-square object-cover object-top'
              src={docInfo.image}
              alt={docInfo.name}
            />
            <span
              className={`absolute top-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-white/95 shadow-xs ${docInfo.available ? 'text-emerald-600' : 'text-gray-500'}`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${docInfo.available ? 'bg-emerald-500' : 'bg-gray-400'}`} />
              {docInfo.available ? 'Available' : 'Not Available'}
            </span>
          </div>
        </div>

        <div className='md:col-span-9 space-y-3.5'>
          <div className='flex flex-wrap items-center gap-2.5'>
            <h1 className='text-2xl sm:text-3xl font-semibold text-gray-900 flex items-center gap-2'>
              {docInfo.name}
              <img className='w-5 h-5' src={assets.verified_icon} alt="Verified" />
            </h1>
          </div>

          <div className='flex flex-wrap items-center gap-2.5 text-sm text-gray-600'>
            <span className='font-medium text-primary'>{docInfo.degree} · {docInfo.speciality}</span>
            <span className='px-3 py-0.5 rounded-full border border-indigo-100 bg-[#F8FAFF] text-xs font-semibold text-gray-700'>
              {docInfo.experience}
            </span>
          </div>

          <div className='space-y-1'>
            <p className='flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-gray-700'>
              About <img className='w-3.5 h-3.5' src={assets.info_icon} alt="" />
            </p>
            <p className='text-sm text-gray-600 leading-relaxed max-w-3xl'>{docInfo.about}</p>
          </div>

          <div className='flex flex-wrap items-center gap-6 pt-1 text-sm'>
            <p className='text-gray-600'>
              Appointment Fee:{' '}
              <span className='text-lg font-bold text-primary'>{currencySymbol}{docInfo.fees}</span>
            </p>
            {(docInfo.address?.line1 || docInfo.address?.line2) && (
              <p className='text-xs text-gray-500'>
                Clinic: {[docInfo.address.line1, docInfo.address.line2].filter(Boolean).join(', ')}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* ---------- Grouped Booking Slots Card ---------- */}
      <div className='bg-white border border-indigo-100 rounded-3xl p-5 sm:p-7 shadow-xs space-y-6'>
        <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-indigo-50 pb-4'>
          <div>
            <h2 className='text-lg sm:text-xl font-semibold text-gray-900'>Schedule Appointment</h2>
            <p className='text-xs sm:text-sm text-gray-500'>Choose a date and preferred time slot</p>
          </div>
          {!docInfo.available && (
            <span className='px-3.5 py-1.5 rounded-full bg-rose-50 text-rose-600 border border-rose-200 text-xs font-semibold'>
              Currently Unavailable for Booking
            </span>
          )}
        </div>

        {/* Step 1: 7-Day Date Grid */}
        <div className='space-y-2.5'>
          <p className='text-xs font-bold uppercase tracking-wider text-primary'>1. Select Date</p>
          <div className='grid grid-cols-4 sm:grid-cols-7 gap-2.5'>
            {docSlots.map((day, index) => {
              const isSelected = slotIndex === index
              const hasSlots = day.slots.length > 0
              return (
                <button
                  key={index}
                  type='button'
                  onClick={() => handleSelectDay(index)}
                  className={`py-3 px-2 rounded-2xl border text-center transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-primary text-white border-primary shadow-xs'
                      : hasSlots
                        ? 'bg-[#F8FAFF] border-indigo-100 text-gray-700 hover:bg-[#EEF2FF]'
                        : 'bg-gray-50 border-gray-200 text-gray-400'
                  }`}
                >
                  <p className='text-xs font-medium opacity-80'>{daysOfWeek[day.dateObj.getDay()]}</p>
                  <p className='text-base font-bold mt-0.5'>{day.dateObj.getDate()}</p>
                  <p className='text-[11px] opacity-75 mt-0.5'>
                    {hasSlots ? `${day.slots.length} slots` : 'Full'}
                  </p>
                </button>
              )
            })}
          </div>
        </div>

        {/* Step 2: Morning / Afternoon / Evening Slots */}
        <div className='space-y-3'>
          <p className='text-xs font-bold uppercase tracking-wider text-primary'>2. Select Time Slot</p>

          {selectedDay?.slots.length > 0 ? (
            <div className='grid grid-cols-1 md:grid-cols-3 gap-4'>
              {groupedSlots.map((group) => (
                <div key={group.title} className='rounded-2xl bg-[#F8FAFF] border border-indigo-100 p-4 space-y-3'>
                  <div className='flex items-center justify-between'>
                    <p className='text-xs font-bold text-gray-800'>{group.title}</p>
                    <span className='text-xs text-gray-400'>{group.items.length} available</span>
                  </div>

                  {group.items.length > 0 ? (
                    <div className='grid grid-cols-2 gap-2'>
                      {group.items.map((item, idx) => (
                        <button
                          key={idx}
                          type='button'
                          onClick={() => setSlotTime(item.time)}
                          className={`py-2 px-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                            item.time === slotTime
                              ? 'bg-primary text-white border-primary shadow-xs'
                              : 'bg-white border-indigo-100 text-gray-600 hover:border-primary/40 hover:text-primary'
                          }`}
                        >
                          {item.time.toLowerCase()}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className='text-xs text-gray-400 py-3 text-center'>No slots available</p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className='rounded-2xl bg-[#F8FAFF] border border-indigo-100 p-6 text-center text-sm text-gray-500'>
              No remaining time slots for {formattedSelectedDate}. Please choose another day above.
            </div>
          )}
        </div>

        {/* Live Summary & Book CTA */}
        <div className='rounded-2xl bg-[#F2F3FF] border border-indigo-100 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4'>
          <div className='text-xs sm:text-sm text-gray-700'>
            <span className='font-semibold text-primary'>Booking Summary: </span>
            {slotTime ? (
              <span className='font-medium'>
                {formattedSelectedDate} at <strong>{slotTime.toLowerCase()}</strong> · Consultation Fee{' '}
                <strong>{currencySymbol}{docInfo.fees}</strong>
              </span>
            ) : (
              <span className='text-gray-500'>
                {formattedSelectedDate} — select a time slot above to continue
              </span>
            )}
          </div>

          <button
            type='button'
            disabled={!docInfo.available || !slotTime || isBooking}
            onClick={bookAppointment}
            className='px-8 py-3 rounded-full bg-primary hover:bg-[#4e5ef0] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-semibold shadow-xs transition-all cursor-pointer shrink-0'
          >
            {isBooking ? 'Booking...' : 'Confirm & Book Appointment →'}
          </button>
        </div>
      </div>

      {/* ---------- Related Doctors ---------- */}
      <RelatedDoctors docId={docId} speciality={docInfo.speciality} />
    </div>
  )
}

export default Appointment
