import React, { useContext, useEffect, useMemo, useState } from 'react'
import { AdminContext } from '../../context/AdminContext'
import { AppContext } from '../../context/AppContext'
import { toast } from 'react-toastify'
import { EXPERIENCE_OPTIONS, SPECIALITIES } from '../../utils/adminConstants'

const DoctorsList = () => {
  const { doctors, aToken, getAllDoctors, changeAvailability, updateDoctor, deleteDoctor } =
    useContext(AdminContext)
  const { currency } = useContext(AppContext)

  const [availabilityFilter, setAvailabilityFilter] = useState('All')
  const [specialityFilter, setSpecialityFilter] = useState('All')
  const [searchQuery, setSearchQuery] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [togglingId, setTogglingId] = useState(null)

  // Edit modal state
  const [editTarget, setEditTarget] = useState(null)
  const [editForm, setEditForm] = useState(null)
  const [editImage, setEditImage] = useState(null)
  const [isSavingEdit, setIsSavingEdit] = useState(false)

  // Delete confirmation modal state
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [isDeleting, setIsDeleting] = useState(false)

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

  const openEditModal = (doc) => {
    setEditTarget(doc)
    setEditImage(null)
    setEditForm({
      name: doc.name || '',
      speciality: doc.speciality || SPECIALITIES[0],
      degree: doc.degree || '',
      experience: doc.experience || EXPERIENCE_OPTIONS[0],
      fees: doc.fees ?? '',
      line1: doc.address?.line1 || '',
      line2: doc.address?.line2 || '',
      about: doc.about || '',
      available: Boolean(doc.available),
      newPassword: '',
    })
  }

  const handleSaveEdit = async (e) => {
    e.preventDefault()
    if (!editTarget || !editForm || isSavingEdit) return

    if (!editForm.name.trim() || !editForm.degree.trim() || !editForm.about.trim()) {
      return toast.error('Please fill in name, degree, and bio.')
    }

    if (Number(editForm.fees) <= 0 || Number.isNaN(Number(editForm.fees))) {
      return toast.error('Consultation fee must be greater than 0.')
    }

    if (editForm.newPassword.trim() && editForm.newPassword.trim().length < 8) {
      return toast.error('Reset password must be at least 8 characters.')
    }

    setIsSavingEdit(true)
    try {
      const formData = new FormData()
      formData.append('docId', editTarget._id)
      formData.append('name', editForm.name.trim())
      formData.append('speciality', editForm.speciality)
      formData.append('degree', editForm.degree.trim())
      formData.append('experience', editForm.experience)
      formData.append('fees', Number(editForm.fees))
      formData.append('address', JSON.stringify({ line1: editForm.line1.trim(), line2: editForm.line2.trim() }))
      formData.append('about', editForm.about.trim())
      formData.append('available', String(Boolean(editForm.available)))
      if (editForm.newPassword.trim()) {
        formData.append('newPassword', editForm.newPassword.trim())
      }
      if (editImage) {
        formData.append('image', editImage)
      }

      const ok = await updateDoctor(formData)
      if (ok) {
        setEditTarget(null)
      }
    } finally {
      setIsSavingEdit(false)
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget || isDeleting) return
    setIsDeleting(true)
    try {
      const ok = await deleteDoctor(deleteTarget._id)
      if (ok) {
        setDeleteTarget(null)
      }
    } finally {
      setIsDeleting(false)
    }
  }

  const availTabs = ['All', 'Available', 'Unavailable']
  const inputClass =
    'w-full rounded-xl border border-indigo-200 bg-[#F8FAFF] px-3.5 py-2 text-xs sm:text-sm text-gray-800 focus:bg-white focus:outline-none focus:border-primary'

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
        <div className='w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4'>
          {filteredDoctors.map((item) => {
            const isToggling = togglingId === item._id
            const hasReviews = Number(item.reviewCount) > 0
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
                  {hasReviews && (
                    <span className='absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full bg-amber-50/95 border border-amber-200 text-amber-700 text-xs font-semibold shadow-xs'>
                      ★ {Number(item.averageRating).toFixed(1)}
                    </span>
                  )}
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

                  <div className='pt-2.5 border-t border-indigo-50 space-y-2.5'>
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

                    <div className='grid grid-cols-2 gap-2'>
                      <button
                        type='button'
                        onClick={() => openEditModal(item)}
                        className='py-1.5 px-2 rounded-lg bg-[#F2F3FF] hover:bg-primary text-primary hover:text-white text-xs font-semibold transition-colors cursor-pointer'
                      >
                        Edit
                      </button>
                      <button
                        type='button'
                        onClick={() => setDeleteTarget(item)}
                        className='py-1.5 px-2 rounded-lg bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 text-xs font-semibold transition-colors cursor-pointer'
                      >
                        Remove
                      </button>
                    </div>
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

      {/* -------- Edit Doctor Modal -------- */}
      {editTarget && editForm && (
        <div className='fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4'>
          <form
            onSubmit={handleSaveEdit}
            className='bg-white border border-indigo-100 rounded-3xl max-w-2xl w-full p-6 shadow-xl space-y-5 max-h-[90vh] overflow-y-auto'
          >
            <div className='flex items-start justify-between gap-4 border-b border-indigo-50 pb-3'>
              <div>
                <h2 className='text-lg font-semibold text-gray-900'>Edit Doctor Profile</h2>
                <p className='text-xs text-gray-500 mt-0.5'>{editTarget.email}</p>
              </div>
              <button
                type='button'
                onClick={() => setEditTarget(null)}
                className='text-gray-400 hover:text-gray-700 text-xl font-bold cursor-pointer'
              >
                ×
              </button>
            </div>

            <div className='flex items-center gap-4'>
              <label htmlFor='edit-doc-img' className='cursor-pointer group relative shrink-0'>
                <img
                  src={editImage ? URL.createObjectURL(editImage) : editTarget.image}
                  alt={editTarget.name}
                  className='w-18 h-18 rounded-2xl object-cover object-top bg-[#F2F3FF] border-2 border-indigo-100 group-hover:opacity-80'
                />
                <input
                  id='edit-doc-img'
                  type='file'
                  accept='image/*'
                  onChange={(e) => setEditImage(e.target.files?.[0] || null)}
                  hidden
                />
              </label>
              <div className='text-xs text-gray-500'>
                <p className='font-semibold text-gray-800'>Profile Portrait</p>
                <p>Click the photo to replace it (optional).</p>
              </div>
            </div>

            <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
              <div>
                <label className='block text-xs font-medium text-gray-600 mb-1'>Full Name</label>
                <input
                  type='text'
                  value={editForm.name}
                  onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))}
                  className={inputClass}
                />
              </div>

              <div>
                <label className='block text-xs font-medium text-gray-600 mb-1'>Speciality</label>
                <select
                  value={editForm.speciality}
                  onChange={(e) => setEditForm((p) => ({ ...p, speciality: e.target.value }))}
                  className={inputClass}
                >
                  {SPECIALITIES.map((spec) => (
                    <option key={spec} value={spec}>{spec}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className='block text-xs font-medium text-gray-600 mb-1'>Qualification / Degree</label>
                <input
                  type='text'
                  value={editForm.degree}
                  onChange={(e) => setEditForm((p) => ({ ...p, degree: e.target.value }))}
                  className={inputClass}
                />
              </div>

              <div>
                <label className='block text-xs font-medium text-gray-600 mb-1'>Experience</label>
                <select
                  value={editForm.experience}
                  onChange={(e) => setEditForm((p) => ({ ...p, experience: e.target.value }))}
                  className={inputClass}
                >
                  {EXPERIENCE_OPTIONS.map((exp) => (
                    <option key={exp} value={exp}>{exp}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className='block text-xs font-medium text-gray-600 mb-1'>Consultation Fee ({currency})</label>
                <input
                  type='number'
                  min='1'
                  value={editForm.fees}
                  onChange={(e) => setEditForm((p) => ({ ...p, fees: e.target.value }))}
                  className={inputClass}
                />
              </div>

              <div>
                <label className='block text-xs font-medium text-gray-600 mb-1'>
                  Reset Password <span className='font-normal text-gray-400'>(Optional, min 8 chars)</span>
                </label>
                <input
                  type='password'
                  value={editForm.newPassword}
                  onChange={(e) => setEditForm((p) => ({ ...p, newPassword: e.target.value }))}
                  placeholder='Leave blank to keep existing password'
                  className={inputClass}
                />
              </div>

              <div>
                <label className='block text-xs font-medium text-gray-600 mb-1'>Clinic Address Line 1</label>
                <input
                  type='text'
                  value={editForm.line1}
                  onChange={(e) => setEditForm((p) => ({ ...p, line1: e.target.value }))}
                  className={inputClass}
                />
              </div>

              <div>
                <label className='block text-xs font-medium text-gray-600 mb-1'>Clinic Address Line 2</label>
                <input
                  type='text'
                  value={editForm.line2}
                  onChange={(e) => setEditForm((p) => ({ ...p, line2: e.target.value }))}
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label className='block text-xs font-medium text-gray-600 mb-1'>Clinical Bio</label>
              <textarea
                rows={3}
                value={editForm.about}
                onChange={(e) => setEditForm((p) => ({ ...p, about: e.target.value }))}
                className={inputClass}
              />
            </div>

            <div className='flex items-center justify-end gap-2.5 pt-2 border-t border-indigo-50'>
              <button
                type='button'
                onClick={() => setEditTarget(null)}
                className='px-5 py-2 rounded-full border border-indigo-200 text-xs font-semibold text-gray-600 cursor-pointer hover:bg-gray-50'
              >
                Cancel
              </button>
              <button
                type='submit'
                disabled={isSavingEdit}
                className='px-6 py-2 rounded-full bg-primary hover:bg-[#4e5ef0] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer'
              >
                {isSavingEdit ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* -------- Delete Doctor Confirmation Modal -------- */}
      {deleteTarget && (
        <div className='fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4'>
          <div className='bg-white border border-indigo-100 rounded-3xl max-w-md w-full p-6 shadow-xl space-y-4'>
            <h2 className='text-lg font-semibold text-gray-900'>Remove Doctor?</h2>
            <p className='text-xs sm:text-sm text-gray-600 leading-relaxed'>
              Are you sure you want to remove <strong>{deleteTarget.name}</strong> ({deleteTarget.speciality}) from the directory? This requires zero active upcoming appointments.
            </p>
            <div className='flex items-center justify-end gap-2.5 pt-2'>
              <button
                type='button'
                onClick={() => setDeleteTarget(null)}
                className='px-5 py-2 rounded-full border border-indigo-200 text-xs font-semibold text-gray-600 cursor-pointer hover:bg-gray-50'
              >
                Cancel
              </button>
              <button
                type='button'
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className='px-6 py-2 rounded-full bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-xs font-semibold cursor-pointer'
              >
                {isDeleting ? 'Removing...' : 'Yes, Remove'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default DoctorsList
