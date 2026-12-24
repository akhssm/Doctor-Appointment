import React, { useContext, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { toast } from 'react-toastify'
import { DoctorContext } from '../../context/DoctorContext'
import { AppContext } from '../../context/AppContext'

const DoctorProfile = () => {
  const navigate = useNavigate()
  const { dToken, profileData, setProfileData, getProfileData, backendUrl } =
    useContext(DoctorContext)
  const { currency } = useContext(AppContext)

  const [isEdit, setIsEdit] = useState(false)
  const [image, setImage] = useState(null)
  const [isSaving, setIsSaving] = useState(false)
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false)
  const [showPasswordForm, setShowPasswordForm] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false)

  useEffect(() => {
    if (dToken) {
      getProfileData()
    }
  }, [dToken])

  const handleCancel = async () => {
    setIsEdit(false)
    setImage(null)
    await getProfileData()
  }

  const uploadPhotoImmediately = async (file) => {
    if (!file || isUploadingPhoto || !profileData) return

    setIsUploadingPhoto(true)
    try {
      const formData = new FormData()
      formData.append('fees', profileData.fees)
      formData.append('address', JSON.stringify(profileData.address || {}))
      formData.append('available', String(Boolean(profileData.available)))
      formData.append('image', file)

      const { data } = await axios.post(backendUrl + '/api/doctor/update-profile', formData, {
        headers: { dToken },
      })

      if (data.success) {
        toast.success('Profile photo updated')
        setImage(null)
        await getProfileData()
      } else {
        toast.error(data.message)
      }
    } catch (error) {
      toast.error(error.message)
      console.log(error)
    } finally {
      setIsUploadingPhoto(false)
    }
  }

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    if (isEdit) {
      setImage(file)
    } else {
      await uploadPhotoImmediately(file)
    }
  }

  const updateProfile = async () => {
    if (isSaving || !profileData) return

    if (Number(profileData.fees) <= 0 || Number.isNaN(Number(profileData.fees))) {
      return toast.error('Please enter a valid consultation fee.')
    }

    setIsSaving(true)
    try {
      const formData = new FormData()
      formData.append('fees', Number(profileData.fees))
      formData.append(
        'address',
        JSON.stringify({
          line1: profileData.address?.line1 || '',
          line2: profileData.address?.line2 || '',
        })
      )
      formData.append('available', String(Boolean(profileData.available)))
      formData.append('about', profileData.about || '')
      if (image) {
        formData.append('image', image)
      }

      const { data } = await axios.post(backendUrl + '/api/doctor/update-profile', formData, {
        headers: { dToken },
      })

      if (data.success) {
        toast.success(data.message)
        setIsEdit(false)
        setImage(null)
        await getProfileData()
      } else {
        toast.error(data.message)
      }
    } catch (error) {
      toast.error(error.message)
      console.log(error)
    } finally {
      setIsSaving(false)
    }
  }

  const updateDoctorPassword = async (e) => {
    e.preventDefault()
    if (isUpdatingPassword) return

    if (!currentPassword || !newPassword || !confirmPassword) {
      return toast.error('Please fill in all password fields.')
    }

    if (newPassword.length < 8) {
      return toast.error('New password must be at least 8 characters.')
    }

    if (newPassword !== confirmPassword) {
      return toast.error('New password and confirmation do not match.')
    }

    setIsUpdatingPassword(true)
    try {
      const { data } = await axios.post(
        backendUrl + '/api/doctor/change-password',
        { currentPassword, newPassword },
        { headers: { dToken } }
      )

      if (data.success) {
        toast.success(data.message)
        setCurrentPassword('')
        setNewPassword('')
        setConfirmPassword('')
        setShowPasswordForm(false)
      } else {
        toast.error(data.message)
      }
    } catch (error) {
      toast.error(error.message)
    } finally {
      setIsUpdatingPassword(false)
    }
  }

  const inputClassName =
    'w-full rounded-xl border border-indigo-200 bg-[#F8FAFF] px-3.5 py-2 text-sm text-gray-800 focus:bg-white focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all'

  return profileData && (
    <div className='py-1 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start'>
      {/* -------- Left Doctor Summary Card -------- */}
      <div className='lg:col-span-4 bg-white border border-indigo-100 rounded-3xl p-6 shadow-xs text-center space-y-5'>
        <div className='flex flex-col items-center gap-2'>
          <label
            htmlFor='doctor-photo-input'
            title='Click to add or change photo'
            className='inline-block relative cursor-pointer group'
          >
            <img
              className={`w-28 h-28 rounded-2xl object-cover object-top bg-[#F2F3FF] border-4 border-[#EEF2FF] shadow-sm transition-opacity ${
                isUploadingPhoto ? 'opacity-50' : 'group-hover:opacity-80'
              }`}
              src={image ? URL.createObjectURL(image) : profileData.image}
              alt={profileData.name || 'Doctor'}
            />
            <span className='absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-primary text-white border-2 border-white shadow-sm flex items-center justify-center'>
              <svg className='w-4 h-4' fill='none' stroke='currentColor' strokeWidth='2' viewBox='0 0 24 24'>
                <path strokeLinecap='round' strokeLinejoin='round' d='M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z' />
                <path strokeLinecap='round' strokeLinejoin='round' d='M15 13a3 3 0 11-6 0 3 3 0 016 0z' />
              </svg>
            </span>
            <input
              id='doctor-photo-input'
              type='file'
              accept='image/*'
              onChange={handlePhotoChange}
              disabled={isUploadingPhoto || isSaving}
              hidden
            />
          </label>

          {isUploadingPhoto && (
            <p className='text-xs font-medium text-primary'>Uploading photo...</p>
          )}
          {image && !isUploadingPhoto && (
            <p className='text-xs font-medium text-primary'>Photo selected (click Save Changes)</p>
          )}
        </div>

        <div className='space-y-1'>
          <h1 className='text-xl font-semibold text-gray-900'>{profileData.name}</h1>
          <p className='text-xs font-semibold text-primary'>
            {profileData.degree} · {profileData.speciality}
          </p>
          <div className='flex flex-wrap items-center justify-center gap-1.5 mt-1'>
            <span className='inline-block px-3 py-0.5 rounded-full bg-[#F8FAFF] border border-indigo-100 text-xs font-medium text-gray-600'>
              {profileData.experience}
            </span>
            <span className='inline-block px-3 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-700'>
              ★ {Number(profileData.reviewCount) > 0 ? `${Number(profileData.averageRating).toFixed(1)} (${profileData.reviewCount})` : 'New'}
            </span>
          </div>
          {profileData.email && (
            <p className='text-xs text-gray-400 pt-1 break-all'>{profileData.email}</p>
          )}
        </div>

        <div className='pt-4 border-t border-indigo-50 space-y-2.5 text-left'>
          <button
            type='button'
            onClick={() => navigate('/doctor-appointments')}
            className='w-full px-4 py-2.5 rounded-xl bg-[#F2F3FF] hover:bg-primary hover:text-white text-primary text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer'
          >
            <span>My Appointments</span>
            <span>→</span>
          </button>
          <button
            type='button'
            onClick={() => navigate('/doctor-dashboard')}
            className='w-full px-4 py-2.5 rounded-xl bg-[#F8FAFF] hover:bg-[#EEF2FF] border border-indigo-100 text-gray-700 text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer'
          >
            <span>Doctor Dashboard</span>
            <span>→</span>
          </button>
        </div>
      </div>

      {/* -------- Right Practice Details + Reviews + Security -------- */}
      <div className='lg:col-span-8 space-y-6'>
        <div className='bg-white border border-indigo-100 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6'>
        <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-indigo-100 pb-4'>
          <div>
            <h2 className='text-lg sm:text-xl font-semibold text-gray-900'>Profile &amp; Settings</h2>
            <p className='text-xs sm:text-sm text-gray-500 mt-0.5'>
              Click your photo anytime to update your portrait, or edit consultation fee, clinic address, and bio.
            </p>
          </div>

          {isEdit ? (
            <div className='flex items-center gap-2.5'>
              <button
                type='button'
                disabled={isSaving}
                onClick={handleCancel}
                className='px-5 py-2 rounded-full border border-indigo-200 bg-white text-gray-600 hover:bg-gray-50 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60'
              >
                Cancel
              </button>
              <button
                type='button'
                disabled={isSaving}
                onClick={updateProfile}
                className='px-6 py-2 rounded-full bg-primary hover:bg-[#4e5ef0] text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer disabled:opacity-60'
              >
                {isSaving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          ) : (
            <button
              type='button'
              onClick={() => setIsEdit(true)}
              className='px-6 py-2 rounded-full bg-primary hover:bg-[#4e5ef0] text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer self-start sm:self-auto'
            >
              Edit Profile
            </button>
          )}
        </div>

        <div className='space-y-5'>
          <p className='text-xs font-bold uppercase tracking-wider text-primary border-b border-indigo-50 pb-2'>
            Practice &amp; Clinic Details
          </p>

          <div className='grid grid-cols-1 sm:grid-cols-2 gap-5'>
            <div>
              <p className='text-xs font-medium text-gray-400 mb-1'>Consultation Fee ({currency})</p>
              {isEdit ? (
                <input
                  type='number'
                  min='1'
                  className={inputClassName}
                  value={profileData.fees ?? ''}
                  onChange={(e) => setProfileData((prev) => ({ ...prev, fees: e.target.value }))}
                />
              ) : (
                <p className='text-lg font-bold text-primary'>
                  {currency}{profileData.fees}
                </p>
              )}
            </div>

            <div>
              <p className='text-xs font-medium text-gray-400 mb-1'>Booking Availability</p>
              <div className='pt-1'>
                <button
                  type='button'
                  role='switch'
                  aria-checked={Boolean(profileData.available)}
                  disabled={!isEdit}
                  onClick={() =>
                    isEdit && setProfileData((prev) => ({ ...prev, available: !prev.available }))
                  }
                  className={`inline-flex items-center gap-2.5 ${
                    isEdit ? 'cursor-pointer' : 'cursor-default opacity-90'
                  }`}
                >
                  <span
                    className={`w-9 h-5 rounded-full p-0.5 flex items-center transition-colors ${
                      profileData.available ? 'bg-emerald-500 justify-end' : 'bg-gray-300 justify-start'
                    }`}
                  >
                    <span className='w-4 h-4 rounded-full bg-white shadow-xs' />
                  </span>
                  <span
                    className={`text-xs font-semibold ${
                      profileData.available ? 'text-emerald-700' : 'text-gray-500'
                    }`}
                  >
                    {profileData.available ? 'Available for Booking' : 'Currently Unavailable'}
                  </span>
                </button>
              </div>
            </div>
          </div>

          <div>
            <p className='text-xs font-medium text-gray-400 mb-1'>Clinic Address</p>
            {isEdit ? (
              <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
                <input
                  type='text'
                  className={inputClassName}
                  placeholder='Address line 1'
                  value={profileData.address?.line1 || ''}
                  onChange={(e) =>
                    setProfileData((prev) => ({
                      ...prev,
                      address: { ...(prev.address || {}), line1: e.target.value },
                    }))
                  }
                />
                <input
                  type='text'
                  className={inputClassName}
                  placeholder='Address line 2'
                  value={profileData.address?.line2 || ''}
                  onChange={(e) =>
                    setProfileData((prev) => ({
                      ...prev,
                      address: { ...(prev.address || {}), line2: e.target.value },
                    }))
                  }
                />
              </div>
            ) : (
              <p className='text-sm font-medium text-gray-800 leading-relaxed'>
                {profileData.address?.line1 || profileData.address?.line2 ? (
                  <>
                    {profileData.address?.line1}
                    {profileData.address?.line1 && profileData.address?.line2 && <br />}
                    {profileData.address?.line2}
                  </>
                ) : (
                  'Not provided'
                )}
              </p>
            )}
          </div>

          <div>
            <p className='text-xs font-medium text-gray-400 mb-1'>About / Clinical Bio</p>
            {isEdit ? (
              <textarea
                rows={4}
                className={inputClassName}
                placeholder='Describe your clinical background and approach...'
                value={profileData.about || ''}
                onChange={(e) => setProfileData((prev) => ({ ...prev, about: e.target.value }))}
              />
            ) : (
              <p className='text-sm text-gray-600 leading-relaxed'>{profileData.about}</p>
            )}
          </div>
        </div>
        </div>

        {/* -------- Verified Patient Reviews -------- */}
        {Array.isArray(profileData.reviews) && profileData.reviews.length > 0 && (
          <div className='bg-white border border-indigo-100 rounded-3xl p-6 sm:p-8 shadow-xs space-y-4'>
            <div className='flex items-center justify-between gap-3 border-b border-indigo-50 pb-3'>
              <div>
                <h2 className='text-lg font-semibold text-gray-900'>Patient Feedback</h2>
                <p className='text-xs text-gray-500 mt-0.5'>
                  {profileData.reviewCount} verified review{profileData.reviewCount === 1 ? '' : 's'}
                </p>
              </div>
              <span className='px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-xs font-semibold'>
                ★ {Number(profileData.averageRating).toFixed(1)} / 5
              </span>
            </div>

            <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
              {profileData.reviews.slice(0, 4).map((rev, idx) => (
                <div key={rev.appointmentId || idx} className='rounded-2xl bg-[#F8FAFF] border border-indigo-100 p-4 space-y-1.5'>
                  <div className='flex items-center justify-between gap-2'>
                    <p className='text-xs font-semibold text-gray-900 truncate'>{rev.userName || 'Verified Patient'}</p>
                    <span className='text-xs font-semibold text-amber-600'>{'★'.repeat(rev.rating || 5)}</span>
                  </div>
                  {rev.comment && <p className='text-xs text-gray-600 leading-relaxed'>{rev.comment}</p>}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* -------- Security & Password Card -------- */}
        <div className='bg-white border border-indigo-100 rounded-3xl p-6 sm:p-8 shadow-xs space-y-4'>
          <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-3'>
            <div>
              <h2 className='text-lg font-semibold text-gray-900'>Security &amp; Password</h2>
              <p className='text-xs sm:text-sm text-gray-500 mt-0.5'>
                Update your staff login password (minimum 8 characters).
              </p>
            </div>
            <button
              type='button'
              onClick={() => setShowPasswordForm((prev) => !prev)}
              className='px-5 py-2 rounded-full border border-indigo-200 bg-[#F8FAFF] hover:bg-[#EEF2FF] text-primary text-xs font-semibold transition-colors cursor-pointer self-start sm:self-auto'
            >
              {showPasswordForm ? 'Close' : 'Change Password'}
            </button>
          </div>

          {showPasswordForm && (
            <form onSubmit={updateDoctorPassword} className='grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-indigo-50'>
              <div>
                <label className='block text-xs font-medium text-gray-500 mb-1'>Current Password</label>
                <input
                  type='password'
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder='Enter current password'
                  className={inputClassName}
                />
              </div>
              <div>
                <label className='block text-xs font-medium text-gray-500 mb-1'>New Password</label>
                <input
                  type='password'
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder='Min. 8 characters'
                  className={inputClassName}
                />
              </div>
              <div>
                <label className='block text-xs font-medium text-gray-500 mb-1'>Confirm New Password</label>
                <input
                  type='password'
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder='Re-enter new password'
                  className={inputClassName}
                />
              </div>
              <div className='sm:col-span-3 flex justify-end'>
                <button
                  type='submit'
                  disabled={isUpdatingPassword}
                  className='px-6 py-2 rounded-full bg-primary hover:bg-[#4e5ef0] disabled:opacity-60 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer'
                >
                  {isUpdatingPassword ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}

export default DoctorProfile
