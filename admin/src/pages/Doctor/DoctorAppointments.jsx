import React, { useContext, useEffect, useMemo, useState } from 'react'
import { DoctorContext } from '../../context/DoctorContext'
import { AppContext } from '../../context/AppContext'
import { toast } from 'react-toastify'

const escapeCsv = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`

const DoctorAppointments = () => {
  const { dToken, appointments, getAppointments, completeAppointment, cancelAppointment, savePrescription } =
    useContext(DoctorContext)
  const { calculateAge, slotDateFormat, currency } = useContext(AppContext)

  const [statusFilter, setStatusFilter] = useState('All')
  const [paymentFilter, setPaymentFilter] = useState('All')
  const [searchQuery, setSearchQuery] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [busyAction, setBusyAction] = useState(null)

  // Consultation drawer & prescription form state
  const [selectedId, setSelectedId] = useState(null)
  const [rxNotes, setRxNotes] = useState('')
  const [rxMeds, setRxMeds] = useState('')
  const [rxFollowUp, setRxFollowUp] = useState('')

  useEffect(() => {
    if (dToken) {
      Promise.resolve(getAppointments()).finally(() => setIsLoading(false))
    } else {
      setIsLoading(false)
    }
  }, [dToken])

  const orderedAppointments = useMemo(() => [...appointments].reverse(), [appointments])

  const selectedAppointment = useMemo(
    () => orderedAppointments.find((item) => item._id === selectedId) || null,
    [orderedAppointments, selectedId]
  )

  const patientHistory = useMemo(() => {
    if (!selectedAppointment) return []
    return orderedAppointments.filter(
      (item) => item.userId === selectedAppointment.userId && item._id !== selectedAppointment._id
    )
  }, [orderedAppointments, selectedAppointment])

  const openConsultationDrawer = (item) => {
    setSelectedId(item._id)
    setRxNotes(item.prescription?.notes || '')
    setRxMeds(item.prescription?.medications || '')
    setRxFollowUp(item.prescription?.followUpDate || '')
  }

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
        (paymentFilter === 'Online' && Boolean(item.payment)) ||
        (paymentFilter === 'Cash' && !item.payment)

      const matchesQuery =
        !query ||
        item.userData?.name?.toLowerCase().includes(query) ||
        item.symptoms?.toLowerCase().includes(query)

      return matchesStatus && matchesPayment && matchesQuery
    })
  }, [orderedAppointments, statusFilter, paymentFilter, searchQuery])

  const filteredTotalFees = useMemo(
    () => filteredAppointments.reduce((sum, item) => sum + Number(item.amount || 0), 0),
    [filteredAppointments]
  )

  const handleAction = async (type, appointmentId) => {
    if (busyAction) return
    setBusyAction(`${type}:${appointmentId}`)
    try {
      if (type === 'complete') {
        await completeAppointment(appointmentId)
      } else {
        await cancelAppointment(appointmentId)
      }
    } finally {
      setBusyAction(null)
    }
  }

  const handleSavePrescription = async (markCompleted) => {
    if (!selectedAppointment || busyAction) return
    if (!rxNotes.trim() && !rxMeds.trim()) {
      return toast.error('Please enter diagnosis notes or prescribed medications.')
    }

    setBusyAction(`rx:${selectedAppointment._id}`)
    try {
      const ok = await savePrescription({
        appointmentId: selectedAppointment._id,
        notes: rxNotes.trim(),
        medications: rxMeds.trim(),
        followUpDate: rxFollowUp,
        markCompleted,
      })
      if (ok && markCompleted) {
        setSelectedId(null)
      }
    } finally {
      setBusyAction(null)
    }
  }

  const handleExportCsv = () => {
    if (!filteredAppointments.length) {
      return toast.info('No appointments to export.')
    }

    const headers = ['#', 'Patient', 'Age', 'Visit Type', 'Symptoms', 'Date', 'Time', 'Payment', 'Fee', 'Status', 'Has Prescription']
    const csvRows = filteredAppointments.map((item, idx) => {
      const status = item.cancelled ? 'Cancelled' : item.isCompleted ? 'Completed' : 'Upcoming'
      return [
        idx + 1,
        item.userData?.name || '',
        calculateAge(item.userData?.dob),
        item.visitType || 'In-Clinic',
        item.symptoms || '',
        slotDateFormat(item.slotDate),
        item.slotTime || '',
        item.payment ? 'Online' : 'Cash',
        `${currency}${item.amount ?? 0}`,
        status,
        item.prescription ? 'Yes' : 'No',
      ].map(escapeCsv).join(',')
    })

    const csvContent = [headers.map(escapeCsv).join(','), ...csvRows].join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `doctor-appointments-${statusFilter.toLowerCase()}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  const tabs = ['All', 'Upcoming', 'Completed', 'Cancelled']

  return (
    <div className='w-full space-y-5'>
      {/* -------- Page Header -------- */}
      <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-3'>
        <div>
          <h1 className='text-xl sm:text-2xl font-semibold text-gray-900'>My Appointments</h1>
          <p className='text-xs sm:text-sm text-gray-500 mt-0.5'>
            Showing <strong className='text-gray-800'>{filteredAppointments.length}</strong> bookings · Total fees{' '}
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
            placeholder='Search patient or symptoms...'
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
            <option value='Online'>Online Only</option>
            <option value='Cash'>Cash Only</option>
          </select>
        </div>
      </div>

      {/* -------- Evenly Aligned Appointments Table -------- */}
      <div className='bg-white border border-indigo-100 rounded-2xl shadow-xs overflow-hidden'>
        <div className='hidden lg:grid grid-cols-[0.35fr_2fr_0.45fr_1.45fr_0.8fr_0.65fr_2.2fr] items-center gap-3 px-6 py-3.5 border-b border-indigo-100 bg-[#F8FAFF] text-xs font-bold uppercase tracking-wider text-gray-400'>
          <p>#</p>
          <p>Patient &amp; Visit Notes</p>
          <p>Age</p>
          <p>Date &amp; Time</p>
          <p className='text-center'>Payment</p>
          <p className='text-right'>Fee</p>
          <p className='text-right'>Action</p>
        </div>

        {isLoading ? (
          <div className='px-6 py-12 text-center text-sm text-gray-500'>
            Loading appointments...
          </div>
        ) : filteredAppointments.length > 0 ? (
          <div className='divide-y divide-indigo-50'>
            {filteredAppointments.map((item, index) => {
              const isCompleting = busyAction === `complete:${item._id}`
              const isCancelling = busyAction === `cancel:${item._id}`

              return (
                <div
                  key={item._id || index}
                  className='grid grid-cols-1 lg:grid-cols-[0.35fr_2fr_0.45fr_1.45fr_0.8fr_0.65fr_2.2fr] items-center gap-3 px-5 sm:px-6 py-3.5 hover:bg-[#F8FAFF] transition-colors text-xs sm:text-sm'
                >
                  <p className='hidden lg:block text-xs font-medium text-gray-400'>{index + 1}</p>

                  {/* Patient + Visit Mode + Symptoms snippet */}
                  <div
                    onClick={() => openConsultationDrawer(item)}
                    className='flex items-center gap-2.5 min-w-0 cursor-pointer group'
                  >
                    <img
                      className='w-9 h-9 rounded-full object-cover bg-[#F2F3FF] border border-indigo-100 shrink-0'
                      src={item.userData?.image}
                      alt={item.userData?.name || 'Patient'}
                    />
                    <div className='min-w-0'>
                      <div className='flex items-center gap-1.5'>
                        <span className='font-semibold text-gray-900 group-hover:text-primary transition-colors truncate'>
                          {item.userData?.name}
                        </span>
                        <span className='px-1.5 py-0.5 rounded-md bg-[#F2F3FF] text-primary text-[10px] font-semibold shrink-0'>
                          {item.visitType === 'Video Consultation' ? 'Video' : 'Clinic'}
                        </span>
                        {item.prescription && (
                          <span className='px-1.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-semibold shrink-0'>
                            Rx
                          </span>
                        )}
                      </div>
                      {item.symptoms && (
                        <p className='text-[11px] text-gray-500 truncate'>{item.symptoms}</p>
                      )}
                    </div>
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
                  <p className='lg:text-right text-sm font-bold text-gray-900 tabular-nums'>
                    <span className='lg:hidden text-xs font-medium text-gray-400 mr-1'>Fee:</span>
                    {currency}{item.amount}
                  </p>

                  {/* Status / Clinical Drawer / Action */}
                  <div className='flex flex-wrap lg:flex-nowrap lg:justify-end items-center gap-1.5'>
                    <button
                      type='button'
                      onClick={() => openConsultationDrawer(item)}
                      className='px-2.5 py-1 rounded-full bg-[#F2F3FF] hover:bg-primary text-primary hover:text-white border border-indigo-100 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap'
                    >
                      {item.prescription ? 'View Rx' : 'Notes / Rx'}
                    </button>

                    {item.cancelled ? (
                      <span className='inline-flex items-center justify-center px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-600 border border-rose-200 whitespace-nowrap'>
                        Cancelled
                      </span>
                    ) : item.isCompleted ? (
                      <span className='inline-flex items-center justify-center px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap'>
                        Completed
                      </span>
                    ) : (
                      <>
                        <button
                          type='button'
                          disabled={Boolean(busyAction)}
                          onClick={() => handleAction('cancel', item._id)}
                          className='px-2.5 py-1 rounded-full bg-rose-50 hover:bg-rose-600 disabled:opacity-60 text-rose-600 hover:text-white border border-rose-200 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap'
                        >
                          {isCancelling ? '...' : 'Cancel'}
                        </button>
                        <button
                          type='button'
                          disabled={Boolean(busyAction)}
                          onClick={() => handleAction('complete', item._id)}
                          className='px-2.5 py-1 rounded-full bg-emerald-50 hover:bg-emerald-600 disabled:opacity-60 text-emerald-700 hover:text-white border border-emerald-200 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap'
                        >
                          {isCompleting ? '...' : 'Complete'}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              )
            })}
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

      {/* -------- Consultation Details, E-Prescription & Patient History Drawer -------- */}
      {selectedAppointment && (
        <div className='fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex justify-end'>
          <div className='bg-white w-full max-w-xl h-full overflow-y-auto shadow-2xl border-l border-indigo-100 p-6 space-y-6'>
            {/* Header */}
            <div className='flex items-start justify-between gap-4 border-b border-indigo-100 pb-4'>
              <div className='flex items-center gap-3.5'>
                <img
                  src={selectedAppointment.userData?.image}
                  alt={selectedAppointment.userData?.name}
                  className='w-14 h-14 rounded-2xl object-cover bg-[#F2F3FF] border border-indigo-100'
                />
                <div>
                  <h2 className='text-lg font-semibold text-gray-900'>
                    {selectedAppointment.userData?.name}
                  </h2>
                  <p className='text-xs text-gray-500 mt-0.5'>
                    Age {calculateAge(selectedAppointment.userData?.dob)} · {selectedAppointment.userData?.gender || 'N/A'} ·{' '}
                    {selectedAppointment.visitType || 'In-Clinic'}
                  </p>
                  <p className='text-xs font-medium text-primary mt-0.5'>
                    {slotDateFormat(selectedAppointment.slotDate)} at {selectedAppointment.slotTime}
                  </p>
                </div>
              </div>

              <button
                type='button'
                onClick={() => setSelectedId(null)}
                className='text-gray-400 hover:text-gray-700 text-2xl font-bold leading-none cursor-pointer'
              >
                ×
              </button>
            </div>

            {/* Patient Contact + Pre-Visit Symptoms */}
            <div className='grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs'>
              <div className='rounded-2xl bg-[#F8FAFF] border border-indigo-100 p-3.5'>
                <p className='font-bold uppercase tracking-wider text-gray-400 text-[10px]'>Contact</p>
                <p className='font-medium text-gray-800 mt-1 break-all'>{selectedAppointment.userData?.email || 'Not provided'}</p>
                <p className='text-gray-600 mt-0.5'>{selectedAppointment.userData?.phone || 'No phone'}</p>
              </div>
              <div className='rounded-2xl bg-[#F8FAFF] border border-indigo-100 p-3.5'>
                <p className='font-bold uppercase tracking-wider text-gray-400 text-[10px]'>Payment &amp; Fee</p>
                <p className='font-bold text-primary text-sm mt-1'>
                  {currency}{selectedAppointment.amount}
                </p>
                <p className='text-gray-600 mt-0.5'>
                  {selectedAppointment.payment ? 'Paid Online' : 'Cash / Pending'}
                </p>
              </div>
            </div>

            <div className='rounded-2xl bg-[#F2F3FF]/70 border border-indigo-100 p-4 space-y-1'>
              <p className='text-xs font-bold uppercase tracking-wider text-primary'>
                Patient Reported Symptoms / Reason
              </p>
              <p className='text-xs sm:text-sm text-gray-700 leading-relaxed'>
                {selectedAppointment.symptoms || 'No pre-visit symptoms or notes entered by the patient.'}
              </p>
            </div>

            {/* Prescription & Consultation Notes Form */}
            <div className='rounded-2xl border border-indigo-100 p-4 sm:p-5 space-y-4'>
              <div className='flex items-center justify-between'>
                <h3 className='text-sm font-semibold text-gray-900'>Consultation Notes &amp; E-Prescription</h3>
                {selectedAppointment.prescription?.updatedAt && (
                  <span className='text-[11px] text-emerald-700 font-medium'>
                    Saved {new Date(selectedAppointment.prescription.updatedAt).toLocaleDateString()}
                  </span>
                )}
              </div>

              {selectedAppointment.cancelled ? (
                <p className='text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-xl p-3'>
                  This appointment is cancelled; prescriptions cannot be added.
                </p>
              ) : (
                <>
                  <div>
                    <label className='block text-xs font-medium text-gray-600 mb-1'>
                      Diagnosis / Clinical Notes
                    </label>
                    <textarea
                      rows={3}
                      maxLength={1000}
                      value={rxNotes}
                      onChange={(e) => setRxNotes(e.target.value)}
                      placeholder='Observation, diagnosis summary, and care advice...'
                      className='w-full rounded-xl border border-indigo-200 bg-[#F8FAFF] px-3.5 py-2 text-xs sm:text-sm text-gray-800 focus:bg-white focus:outline-none focus:border-primary resize-none'
                    />
                  </div>

                  <div>
                    <label className='block text-xs font-medium text-gray-600 mb-1'>
                      Medications &amp; Dosage (Rx)
                    </label>
                    <textarea
                      rows={3}
                      maxLength={1000}
                      value={rxMeds}
                      onChange={(e) => setRxMeds(e.target.value)}
                      placeholder='e.g. Paracetamol 500mg - 1 tab twice daily after meals for 3 days'
                      className='w-full rounded-xl border border-indigo-200 bg-[#F8FAFF] px-3.5 py-2 text-xs sm:text-sm text-gray-800 focus:bg-white focus:outline-none focus:border-primary resize-none'
                    />
                  </div>

                  <div>
                    <label className='block text-xs font-medium text-gray-600 mb-1'>
                      Recommended Follow-Up Date <span className='text-gray-400 font-normal'>(Optional)</span>
                    </label>
                    <input
                      type='date'
                      value={rxFollowUp}
                      onChange={(e) => setRxFollowUp(e.target.value)}
                      className='w-full sm:w-56 rounded-xl border border-indigo-200 bg-[#F8FAFF] px-3.5 py-2 text-xs sm:text-sm text-gray-800 focus:bg-white focus:outline-none focus:border-primary'
                    />
                  </div>

                  <div className='flex flex-wrap justify-end gap-2.5 pt-2'>
                    <button
                      type='button'
                      disabled={Boolean(busyAction)}
                      onClick={() => handleSavePrescription(false)}
                      className='px-4 py-2 rounded-full border border-indigo-200 bg-[#F8FAFF] hover:bg-[#EEF2FF] text-primary text-xs font-semibold cursor-pointer disabled:opacity-60'
                    >
                      {busyAction === `rx:${selectedAppointment._id}` ? 'Saving...' : 'Save Notes Only'}
                    </button>
                    {!selectedAppointment.isCompleted && (
                      <button
                        type='button'
                        disabled={Boolean(busyAction)}
                        onClick={() => handleSavePrescription(true)}
                        className='px-5 py-2 rounded-full bg-primary hover:bg-[#4e5ef0] text-white text-xs font-semibold shadow-xs cursor-pointer disabled:opacity-60'
                      >
                        {busyAction === `rx:${selectedAppointment._id}` ? 'Saving...' : 'Save & Mark Completed'}
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* Patient Visit History with this Doctor */}
            <div className='space-y-3'>
              <h3 className='text-xs font-bold uppercase tracking-wider text-gray-500'>
                Previous Visits With You ({patientHistory.length})
              </h3>

              {patientHistory.length > 0 ? (
                <div className='space-y-2.5'>
                  {patientHistory.map((past) => (
                    <div
                      key={past._id}
                      onClick={() => openConsultationDrawer(past)}
                      className='rounded-2xl bg-[#F8FAFF] hover:bg-[#EEF2FF] border border-indigo-100 p-3.5 text-xs space-y-1 cursor-pointer transition-colors'
                    >
                      <div className='flex items-center justify-between gap-2'>
                        <span className='font-semibold text-gray-900'>
                          {slotDateFormat(past.slotDate)} · {past.slotTime}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          past.cancelled
                            ? 'bg-rose-50 text-rose-600'
                            : past.isCompleted
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-indigo-50 text-primary'
                        }`}>
                          {past.cancelled ? 'Cancelled' : past.isCompleted ? 'Completed' : 'Upcoming'}
                        </span>
                      </div>
                      {past.symptoms && <p className='text-gray-600 truncate'>Symptoms: {past.symptoms}</p>}
                      {past.prescription?.notes && (
                        <p className='text-emerald-800 truncate'>Notes: {past.prescription.notes}</p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className='text-xs text-gray-400 bg-[#F8FAFF] border border-indigo-50 rounded-xl p-4 text-center'>
                  First recorded appointment with this patient.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default DoctorAppointments
