import React, { useContext, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AppContext } from '../context/AppContext'
import axios from 'axios'
import { toast } from 'react-toastify'

const MyProfile = () => {
  const navigate = useNavigate()
  const { userData, setUserData, token, backendurl, loadUserProfileData, favoriteDoctors } = useContext(AppContext)

  const [isEdit, setIsEdit] = useState(false)
  const [image, setImage] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false)
  const [showPasswordForm, setShowPasswordForm] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false)

  const handleCancel = async () => {
    setIsEdit(false)
    setImage(false)
    await loadUserProfileData()
  }

  const uploadPhotoImmediately = async (file) => {
    if (!file || isUploadingPhoto) return

    setIsUploadingPhoto(true)
    try {
      const formData = new FormData()
      formData.append('name', userData.name || '')
      formData.append('phone', userData.phone || '0000000000')
      formData.append('address', JSON.stringify({
        line1: userData.address?.line1 || '',
        line2: userData.address?.line2 || '',
      }))
      formData.append('gender', userData.gender || 'Not Selected')
      formData.append('dob', userData.dob || 'Not Selected')
      formData.append('image', file)

      const { data } = await axios.post(backendurl + '/api/user/update-profile', formData, { headers: { token } })

      if (data.success) {
        toast.success('Profile photo updated')
        await loadUserProfileData()
        setImage(false)
      } else {
        toast.error(data.message)
      }
    } catch (error) {
      console.log(error)
      toast.error(error.message)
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

  const updateUserProfileData = async () => {
    if (isSaving) return

    if (!userData.name?.trim() || !userData.phone?.trim()) {
      return toast.error('Please enter your name and phone number.')
    }

    setIsSaving(true)
    try {
      const formData = new FormData()

      formData.append('name', userData.name)
      formData.append('phone', userData.phone)
      formData.append('address', JSON.stringify({
        line1: userData.address?.line1 || '',
        line2: userData.address?.line2 || '',
      }))
      formData.append('gender', userData.gender || 'Not Selected')
      formData.append('dob', userData.dob || 'Not Selected')

      image && formData.append('image', image)

      const { data } = await axios.post(backendurl + '/api/user/update-profile', formData, { headers: { token } })

      if (data.success) {
        toast.success(data.message)
        await loadUserProfileData()
        setIsEdit(false)
        setImage(false)
      } else {
        toast.error(data.message)
      }
    } catch (error) {
      console.log(error)
      toast.error(error.message)
    } finally {
      setIsSaving(false)
    }
  }

  const updateUserPassword = async (e) => {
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
        backendurl + '/api/user/change-password',
        { currentPassword, newPassword },
        { headers: { token } }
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
      console.log(error)
      toast.error(error.message)
    } finally {
      setIsUpdatingPassword(false)
    }
  }

  const inputClassName =
    'w-full rounded-xl border border-indigo-200 bg-[#F8FAFF] px-3.5 py-2 text-sm text-gray-800 focus:bg-white focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all'

  return userData && (
    <div className='py-2 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start'>
      {/* -------- Left Patient Summary Card -------- */}
      <div className='lg:col-span-4 bg-white border border-indigo-100 rounded-3xl p-6 shadow-xs text-center space-y-5'>
        <div className='flex flex-col items-center gap-2'>
          <label htmlFor="profile-photo-input" title="Click to add or change photo" className='inline-block relative cursor-pointer group'>
            <img
              className={`w-28 h-28 rounded-2xl object-cover border-4 border-[#EEF2FF] shadow-sm transition-opacity ${isUploadingPhoto ? 'opacity-50' : 'group-hover:opacity-80'}`}
              src={image ? URL.createObjectURL(image) : userData.image}
              alt={userData.name || 'Profile'}
            />
            <span className='absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-primary text-white border-2 border-white shadow-sm flex items-center justify-center'>
              <svg className='w-4 h-4' fill='none' stroke='currentColor' strokeWidth='2' viewBox='0 0 24 24'>
                <path strokeLinecap='round' strokeLinejoin='round' d='M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z' />
                <path strokeLinecap='round' strokeLinejoin='round' d='M15 13a3 3 0 11-6 0 3 3 0 016 0z' />
              </svg>
            </span>
            <input
              onChange={handlePhotoChange}
              type="file"
              id="profile-photo-input"
              accept="image/*"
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
          {isEdit ? (
            <input
              className={`${inputClassName} text-center font-semibold text-base`}
              type="text"
              value={userData.name || ''}
              onChange={(e) => setUserData((prev) => ({ ...prev, name: e.target.value }))}
              placeholder='Full Name'
            />
          ) : (
            <h1 className='text-xl font-semibold text-gray-900'>{userData.name}</h1>
          )}
          <p className='text-xs text-gray-500 break-all'>{userData.email}</p>
        </div>

        <div className='pt-4 border-t border-indigo-50 space-y-2.5 text-left'>
          <button
            type='button'
            onClick={() => { navigate('/my-appointments'); scrollTo(0, 0) }}
            className='w-full px-4 py-2.5 rounded-xl bg-[#F2F3FF] hover:bg-primary hover:text-white text-primary text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer'
          >
            <span>My Appointments</span>
            <span>→</span>
          </button>
          <button
            type='button'
            onClick={() => { navigate('/doctors'); scrollTo(0, 0) }}
            className='w-full px-4 py-2.5 rounded-xl bg-[#F8FAFF] hover:bg-[#EEF2FF] border border-indigo-100 text-gray-700 text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer'
          >
            <span>Book New Doctor</span>
            <span>→</span>
          </button>
          <button
            type='button'
            onClick={() => { navigate('/doctors?saved=1'); scrollTo(0, 0) }}
            className='w-full px-4 py-2.5 rounded-xl bg-[#F8FAFF] hover:bg-rose-50 border border-indigo-100 hover:border-rose-200 text-gray-700 hover:text-rose-700 text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer'
          >
            <span>Saved Doctors</span>
            <span className='px-2 py-0.5 rounded-full bg-rose-50 text-rose-600 border border-rose-200'>{favoriteDoctors.length}</span>
          </button>
        </div>
      </div>

      {/* -------- Right Structured Account Details + Security -------- */}
      <div className='lg:col-span-8 space-y-6'>
        <div className='bg-white border border-indigo-100 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6'>
        <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-indigo-100 pb-4'>
          <div>
            <h2 className='text-lg sm:text-xl font-semibold text-gray-900'>Account Details</h2>
            <p className='text-xs sm:text-sm text-gray-500 mt-0.5'>
              Keep your contact and personal information up to date.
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
                onClick={updateUserProfileData}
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

        <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
          {/* Contact Information */}
          <div className='space-y-4'>
            <p className='text-xs font-bold uppercase tracking-wider text-primary border-b border-indigo-50 pb-2'>
              Contact Information
            </p>

            <div className='space-y-3.5 text-sm'>
              <div>
                <p className='text-xs font-medium text-gray-400'>Email Address</p>
                <p className='font-medium text-gray-800 mt-0.5 break-all'>{userData.email}</p>
              </div>

              <div>
                <p className='text-xs font-medium text-gray-400 mb-1'>Phone Number</p>
                {isEdit ? (
                  <input
                    className={inputClassName}
                    type="text"
                    value={userData.phone || ''}
                    onChange={(e) => setUserData((prev) => ({ ...prev, phone: e.target.value }))}
                    placeholder='Enter phone number'
                  />
                ) : (
                  <p className='font-medium text-gray-800'>{userData.phone || 'Not provided'}</p>
                )}
              </div>

              <div>
                <p className='text-xs font-medium text-gray-400 mb-1'>Address</p>
                {isEdit ? (
                  <div className='space-y-2'>
                    <input
                      className={inputClassName}
                      type="text"
                      value={userData.address?.line1 || ''}
                      onChange={(e) => setUserData((prev) => ({ ...prev, address: { ...(prev.address || {}), line1: e.target.value } }))}
                      placeholder='Address line 1'
                    />
                    <input
                      className={inputClassName}
                      type="text"
                      value={userData.address?.line2 || ''}
                      onChange={(e) => setUserData((prev) => ({ ...prev, address: { ...(prev.address || {}), line2: e.target.value } }))}
                      placeholder='Address line 2'
                    />
                  </div>
                ) : (
                  <p className='font-medium text-gray-800 leading-relaxed'>
                    {userData.address?.line1 || userData.address?.line2 ? (
                      <>
                        {userData.address?.line1}
                        {userData.address?.line1 && userData.address?.line2 && <br />}
                        {userData.address?.line2}
                      </>
                    ) : (
                      'Not provided'
                    )}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Basic Information */}
          <div className='space-y-4'>
            <p className='text-xs font-bold uppercase tracking-wider text-primary border-b border-indigo-50 pb-2'>
              Basic Information
            </p>

            <div className='space-y-3.5 text-sm'>
              <div>
                <p className='text-xs font-medium text-gray-400 mb-1'>Gender</p>
                {isEdit ? (
                  <select
                    className={inputClassName}
                    onChange={(e) => setUserData((prev) => ({ ...prev, gender: e.target.value }))}
                    value={userData.gender || 'Not Selected'}
                  >
                    <option value="Not Selected">Select Gender</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                ) : (
                  <p className='font-medium text-gray-800'>{userData.gender || 'Not Selected'}</p>
                )}
              </div>

              <div>
                <p className='text-xs font-medium text-gray-400 mb-1'>Date of Birth</p>
                {isEdit ? (
                  <input
                    className={inputClassName}
                    type="date"
                    onChange={(e) => setUserData((prev) => ({ ...prev, dob: e.target.value }))}
                    value={userData.dob && userData.dob !== 'Not Selected' ? userData.dob : ''}
                  />
                ) : (
                  <p className='font-medium text-gray-800'>{userData.dob || 'Not Selected'}</p>
                )}
              </div>
            </div>
          </div>
        </div>
        </div>

        {/* -------- Password & Security Card -------- */}
        <div className='bg-white border border-indigo-100 rounded-3xl p-6 sm:p-8 shadow-xs space-y-4'>
          <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-3'>
            <div>
              <h2 className='text-lg font-semibold text-gray-900'>Security &amp; Password</h2>
              <p className='text-xs sm:text-sm text-gray-500 mt-0.5'>
                Update your account password (minimum 8 characters).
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
            <form onSubmit={updateUserPassword} className='grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-indigo-50'>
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

export default MyProfile
