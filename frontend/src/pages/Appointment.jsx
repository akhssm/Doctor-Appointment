import React, { useContext, useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AppContext } from '../context/AppContext'
import { assets } from '../assets/assets'
import RelatedDoctors from '../components/RelatedDoctors'
import { HeartIcon } from '../components/DoctorCard'
import { toast } from 'react-toastify'
import axios from 'axios'
import { DAYS_OF_WEEK, buildUpcomingDays, getSymptomsForSpeciality, groupSlotsByPeriod } from '../utils/slotUtils'

const Appointment = () => {
  const { docId } = useParams()
  const { doctors, currencySymbol, backendurl, token, getDoctorsData, favoriteDoctors, toggleFavoriteDoctor } = useContext(AppContext)

  const navigate = useNavigate()

  const [docInfo, setDocInfo] = useState(null)
  const [docSlots, setDocSlots] = useState([])
  const [slotIndex, setSlotIndex] = useState(0)
  const [slotTime, setSlotTime] = useState('')
  const [visitType, setVisitType] = useState('In-Clinic')
  const [symptoms, setSymptoms] = useState('')
  const [isBooking, setIsBooking] = useState(false)

  useEffect(() => {
    const found = doctors.find((doc) => doc._id === docId) || null
    setDocInfo(found)
    setSlotTime('')
  }, [doctors, docId])

  useEffect(() => {
    setSymptoms('')
  }, [docId])

  useEffect(() => {
    if (!docInfo) return

    const days = buildUpcomingDays(docInfo.slots_booked || {})
    setDocSlots(days)
    const firstAvailableDay = days.findIndex((d) => d.slots.length > 0)
    setSlotIndex(firstAvailableDay >= 0 ? firstAvailableDay : 0)
    setSlotTime('')
  }, [docInfo])

  const selectedDay = docSlots[slotIndex]
  const groupedSlots = useMemo(() => groupSlotsByPeriod(selectedDay?.slots || []), [selectedDay])

  const handleSelectDay = (idx) => {
    setSlotIndex(idx)
    setSlotTime('')
  }

  const specialitySymptoms = useMemo(
    () => getSymptomsForSpeciality(docInfo?.speciality),
    [docInfo?.speciality]
  )

  const parsedSymptomTokens = useMemo(
    () => symptoms.split(',').map((item) => item.trim()).filter(Boolean),
    [symptoms]
  )

  const isSymptomSelected = (chip) =>
    parsedSymptomTokens.some((tokenItem) => tokenItem.toLowerCase() === chip.toLowerCase())

  const handleToggleSymptomChip = (chip) => {
    setSymptoms((prev) => {
      const tokens = prev.split(',').map((item) => item.trim()).filter(Boolean)
      const exists = tokens.some((item) => item.toLowerCase() === chip.toLowerCase())
      if (exists) {
        return tokens.filter((item) => item.toLowerCase() !== chip.toLowerCase()).join(', ')
      }
      return [...tokens, chip].join(', ').slice(0, 500)
    })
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
      const { data } = await axios.post(
        backendurl + '/api/user/book-appointment',
        {
          docId,
          slotDate: selectedDay.slotDateKey,
          slotTime,
          visitType,
          symptoms: symptoms.trim(),
        },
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

  const isFavorite = favoriteDoctors.includes(docInfo._id)
  const reviews = Array.isArray(docInfo.reviews) ? docInfo.reviews : []
  const hasReviews = Number(docInfo.reviewCount) > 0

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
          <div className='flex flex-wrap items-center justify-between gap-3'>
            <h1 className='text-2xl sm:text-3xl font-semibold text-gray-900 flex items-center gap-2'>
              {docInfo.name}
              <img className='w-5 h-5' src={assets.verified_icon} alt="Verified" />
            </h1>

            <button
              type='button'
              onClick={() => toggleFavoriteDoctor(docInfo._id)}
              className={`px-4 py-2 rounded-full border text-xs font-semibold transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                isFavorite
                  ? 'bg-rose-50 border-rose-200 text-rose-600'
                  : 'bg-[#F8FAFF] border-indigo-100 text-gray-600 hover:border-rose-200 hover:text-rose-600'
              }`}
            >
              <HeartIcon filled={isFavorite} />
              <span>{isFavorite ? 'Saved' : 'Save Doctor'}</span>
            </button>
          </div>

          <div className='flex flex-wrap items-center gap-2.5 text-sm text-gray-600'>
            <span className='font-medium text-primary'>{docInfo.degree} · {docInfo.speciality}</span>
            <span className='px-3 py-0.5 rounded-full border border-indigo-100 bg-[#F8FAFF] text-xs font-semibold text-gray-700'>
              {docInfo.experience}
            </span>
            <span className='px-3 py-0.5 rounded-full border border-amber-200 bg-amber-50 text-xs font-semibold text-amber-700'>
              ★ {hasReviews ? `${Number(docInfo.averageRating).toFixed(1)} (${docInfo.reviewCount} review${docInfo.reviewCount === 1 ? '' : 's'})` : 'New Specialist'}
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

      {/* ---------- Grouped Booking Slots & Consultation Details Card ---------- */}
      <div className='bg-white border border-indigo-100 rounded-3xl p-5 sm:p-7 shadow-xs space-y-6'>
        <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-indigo-50 pb-4'>
          <div>
            <h2 className='text-lg sm:text-xl font-semibold text-gray-900'>Schedule Appointment</h2>
            <p className='text-xs sm:text-sm text-gray-500'>Choose a date, time slot, and share brief visit notes</p>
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
                  <p className='text-xs font-medium opacity-80'>{DAYS_OF_WEEK[day.dateObj.getDay()]}</p>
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

        {/* Step 3: Consultation Mode & Symptoms */}
        <div className='grid grid-cols-1 md:grid-cols-12 gap-5 pt-2 border-t border-indigo-50'>
          <div className='md:col-span-4 space-y-2.5'>
            <p className='text-xs font-bold uppercase tracking-wider text-primary'>3. Consultation Mode</p>
            <div className='grid grid-cols-2 gap-2.5'>
              {['In-Clinic', 'Video Consultation'].map((mode) => (
                <button
                  key={mode}
                  type='button'
                  onClick={() => setVisitType(mode)}
                  className={`py-2.5 px-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                    visitType === mode
                      ? 'bg-primary text-white border-primary shadow-xs'
                      : 'bg-[#F8FAFF] border-indigo-100 text-gray-700 hover:border-primary/40'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div className='md:col-span-8 space-y-2.5'>
            <div className='flex items-center justify-between gap-2'>
              <p className='text-xs font-bold uppercase tracking-wider text-primary'>
                {docInfo.speciality} Symptoms / Reason for Visit{' '}
                <span className='font-normal text-gray-400 normal-case'>(Optional)</span>
              </p>
              <div className='flex items-center gap-3'>
                {symptoms.trim() && (
                  <button
                    type='button'
                    onClick={() => setSymptoms('')}
                    className='text-[11px] font-semibold text-rose-600 hover:text-rose-700 hover:underline cursor-pointer'
                  >
                    Clear all
                  </button>
                )}
                <span className='text-[11px] text-gray-400'>{symptoms.length}/500</span>
              </div>
            </div>

            <div className='flex flex-wrap gap-1.5'>
              {specialitySymptoms.map((chip) => {
                const selected = isSymptomSelected(chip)
                return (
                  <button
                    key={chip}
                    type='button'
                    onClick={() => handleToggleSymptomChip(chip)}
                    aria-pressed={selected}
                    title={selected ? `Remove "${chip}"` : `Select "${chip}"`}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] font-medium cursor-pointer transition-all ${
                      selected
                        ? 'bg-primary border-primary text-white shadow-xs'
                        : 'bg-[#F8FAFF] hover:bg-[#EEF2FF] border-indigo-100 text-gray-600'
                    }`}
                  >
                    <span>{chip}</span>
                    <span className='font-bold leading-none'>{selected ? '×' : '+'}</span>
                  </button>
                )
              })}
            </div>

            <textarea
              rows={2}
              maxLength={500}
              value={symptoms}
              onChange={(e) => setSymptoms(e.target.value)}
              placeholder={`Describe your ${docInfo.speciality.toLowerCase()} symptoms, duration, or questions for the doctor...`}
              className='w-full rounded-xl border border-indigo-100 bg-[#F8FAFF] px-3.5 py-2.5 text-xs sm:text-sm text-gray-800 placeholder:text-gray-400 focus:bg-white focus:outline-none focus:border-primary resize-none'
            />
          </div>
        </div>

        {/* Live Summary & Book CTA */}
        <div className='rounded-2xl bg-[#F2F3FF] border border-indigo-100 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4'>
          <div className='text-xs sm:text-sm text-gray-700'>
            <span className='font-semibold text-primary'>Booking Summary: </span>
            {slotTime ? (
              <span className='font-medium'>
                {formattedSelectedDate} at <strong>{slotTime.toLowerCase()}</strong> · {visitType} · Fee{' '}
                <strong>{currencySymbol}{docInfo.fees}</strong>
              </span>
            ) : (
              <span className='text-gray-500'>
                {formattedSelectedDate} ({visitType}) — select a time slot above to continue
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

      {/* ---------- Verified Patient Reviews ---------- */}
      <div className='bg-white border border-indigo-100 rounded-3xl p-5 sm:p-7 shadow-xs space-y-4'>
        <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-indigo-50 pb-4'>
          <div>
            <h2 className='text-lg sm:text-xl font-semibold text-gray-900'>Verified Patient Reviews</h2>
            <p className='text-xs sm:text-sm text-gray-500'>
              Feedback submitted by patients after completed appointments
            </p>
          </div>

          {hasReviews && (
            <div className='px-4 py-2 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold'>
              ★ {Number(docInfo.averageRating).toFixed(1)} out of 5 · {docInfo.reviewCount} review{docInfo.reviewCount === 1 ? '' : 's'}
            </div>
          )}
        </div>

        {reviews.length > 0 ? (
          <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
            {reviews.slice(0, 6).map((rev, idx) => (
              <div key={rev.appointmentId || idx} className='rounded-2xl bg-[#F8FAFF] border border-indigo-100 p-4 space-y-2.5'>
                <div className='flex items-center justify-between gap-3'>
                  <div className='flex items-center gap-2.5'>
                    {rev.userImage ? (
                      <img src={rev.userImage} alt={rev.userName} className='w-8 h-8 rounded-full object-cover border border-indigo-100' />
                    ) : (
                      <div className='w-8 h-8 rounded-full bg-indigo-100 text-primary text-xs font-bold flex items-center justify-center'>
                        {(rev.userName || 'P')[0]}
                      </div>
                    )}
                    <div>
                      <p className='text-xs font-semibold text-gray-900'>{rev.userName || 'Verified Patient'}</p>
                      <p className='text-[11px] text-gray-400'>
                        {rev.createdAt ? new Date(rev.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Verified Visit'}
                      </p>
                    </div>
                  </div>
                  <span className='px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-xs font-semibold'>
                    {'★'.repeat(rev.rating || 5)}
                  </span>
                </div>

                {rev.comment && (
                  <p className='text-xs sm:text-sm text-gray-600 leading-relaxed'>{rev.comment}</p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className='rounded-2xl bg-[#F8FAFF] border border-indigo-100 p-6 text-center text-xs sm:text-sm text-gray-500'>
            No verified reviews yet. Patients can submit a rating once their consultation is marked completed.
          </div>
        )}
      </div>

      {/* ---------- Related Doctors ---------- */}
      <RelatedDoctors docId={docId} speciality={docInfo.speciality} />
    </div>
  )
}

export default Appointment
