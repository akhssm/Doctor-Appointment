import React, { useState, useContext } from 'react'
import { assets } from '../assets/assets'
import { AdminContext } from '../context/AdminContext'
import axios from 'axios'
import { toast } from 'react-toastify'
import { DoctorContext } from '../context/DoctorContext'
import { useNavigate } from 'react-router-dom'

const Login = () => {

    const [state, setState] = useState('Admin')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [isSubmitting, setIsSubmitting] = useState(false)

    const {setAToken, backendUrl} = useContext(AdminContext)
    const {setDToken} = useContext(DoctorContext)
    const navigate = useNavigate()

    const onSubmitHandler = async (event) => {
        event.preventDefault()
        if (isSubmitting) return

        setIsSubmitting(true)
        try {
            
            if(state === 'Admin') {
                const {data} = await axios.post(backendUrl + '/api/admin/login', {email, password})
                if (data.success) {
                    localStorage.setItem('aToken', data.token)
                    setAToken(data.token)
                    navigate('/admin-dashboard')
                } else {
                    toast.error(data.message)
                }
            } else {

                const {data} = await axios.post(backendUrl + '/api/doctor/login', {email, password})
                if (data.success) {
                    localStorage.setItem('dToken', data.token)
                    setDToken(data.token)
                    navigate('/doctor-dashboard')
                } else {
                    toast.error(data.message)
                }
            }

        } catch (error) {
            toast.error(error.message)
        } finally {
            setIsSubmitting(false)
        }

    }

  const inputClassName =
    'w-full rounded-xl border border-[#DADADA] bg-zinc-50/70 px-3.5 py-2.5 text-sm text-zinc-800 placeholder:text-zinc-400 focus:bg-white focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all'

  return (
    <div className='min-h-screen w-full grid grid-cols-1 md:grid-cols-12 bg-[#F8F9FD]'>
      {/* -------- Left Brand Panel -------- */}
      <div className='hidden md:flex md:col-span-5 bg-gradient-to-br from-primary via-[#5664f5] to-[#4350d8] text-white p-10 lg:p-14 flex-col justify-between relative overflow-hidden'>
        <div className='absolute -right-14 -top-14 w-64 h-64 rounded-full bg-white/10 pointer-events-none' />
        <div className='absolute -left-14 -bottom-16 w-72 h-72 rounded-full bg-white/10 pointer-events-none' />

        <div className='relative z-10'>
          <div className='inline-flex items-center bg-white/95 px-4 py-2.5 rounded-xl shadow-sm'>
            <img className='h-8 w-auto' src={assets.admin_logo} alt="MediCura" />
          </div>
        </div>

        <div className='relative z-10 space-y-6 my-8 max-w-md'>
          <span className='inline-flex items-center gap-2 text-xs font-medium px-3.5 py-1.5 rounded-full bg-white/15'>
            <span className='w-2 h-2 rounded-full bg-emerald-300' />
            Clinic Management Workspace
          </span>
          <h1 className='text-3xl lg:text-4xl font-semibold leading-tight'>
            Manage care, schedules &amp; clinic operations.
          </h1>
          <p className='text-sm lg:text-base text-indigo-100 leading-relaxed'>
            {state === 'Admin'
              ? 'Oversee doctors, monitor appointments, and track clinic earnings from one unified dashboard.'
              : 'Review upcoming patient bookings, update appointment status, and manage your availability.'}
          </p>
          <div className='grid grid-cols-2 gap-4 pt-2'>
            <div className='rounded-2xl bg-white/12 p-4'>
              <p className='text-2xl font-semibold'>Role-Based</p>
              <p className='text-xs text-indigo-100 mt-1'>Admin &amp; Doctor Access</p>
            </div>
            <div className='rounded-2xl bg-white/12 p-4'>
              <p className='text-2xl font-semibold'>Real-Time</p>
              <p className='text-xs text-indigo-100 mt-1'>Appointment Updates</p>
            </div>
          </div>
        </div>

        <p className='relative z-10 text-xs text-indigo-100'>
          Authorized MediCura staff portal · Protected by JWT
        </p>
      </div>

      {/* -------- Right Staff Login Form -------- */}
      <form onSubmit={onSubmitHandler} className='md:col-span-7 min-h-screen px-5 py-10 sm:px-10 lg:px-16 flex flex-col justify-center bg-gradient-to-br from-[#F8F9FD] via-[#F2F3FF] to-[#E8EBFF] text-[#5E5E5E] relative overflow-hidden'>
        <div className='absolute -top-20 -right-20 w-72 h-72 rounded-full bg-primary/10 blur-3xl pointer-events-none' />
        <div className='absolute -bottom-20 -left-16 w-72 h-72 rounded-full bg-primary/10 blur-3xl pointer-events-none' />

        <div className='relative z-10 max-w-md w-full mx-auto space-y-6 bg-white/95 backdrop-blur-xs border border-indigo-100 rounded-3xl p-7 sm:p-9 shadow-xl shadow-primary/10'>
          <div className='md:hidden'>
            <img className='h-8 w-auto mb-2' src={assets.admin_logo} alt="MediCura" />
          </div>

            <div>
              <h2 className='text-2xl font-semibold text-zinc-900 tracking-tight'>
                <span className='text-primary'>{state}</span> Portal Sign In
              </h2>
              <p className='text-sm text-zinc-500 mt-1'>
                {state === 'Admin'
                  ? 'Manage doctors, appointments, and clinic analytics.'
                  : 'Access your patient schedule, bookings, and consultation profile.'}
              </p>
            </div>

            <div className='grid grid-cols-2 bg-zinc-100 p-1 rounded-xl'>
              <button
                type='button'
                onClick={()=>setState('Admin')}
                className={`py-2 rounded-lg text-xs sm:text-sm font-medium transition-all cursor-pointer ${state === 'Admin' ? 'bg-white text-primary shadow-xs' : 'text-zinc-500 hover:text-zinc-700'}`}
              >
                Admin Portal
              </button>
              <button
                type='button'
                onClick={()=>setState('Doctor')}
                className={`py-2 rounded-lg text-xs sm:text-sm font-medium transition-all cursor-pointer ${state === 'Doctor' ? 'bg-white text-primary shadow-xs' : 'text-zinc-500 hover:text-zinc-700'}`}
              >
                Doctor Portal
              </button>
            </div>

            <div className='space-y-4'>
              <div>
                <label className='block text-xs font-medium text-zinc-700 mb-1.5'>Email Address</label>
                <input
                  onChange={(e)=>setEmail(e.target.value)}
                  value={email}
                  placeholder='name@medicura.com'
                  className={inputClassName}
                  type="email"
                  required
                />
              </div>

              <div>
                <label className='block text-xs font-medium text-zinc-700 mb-1.5'>Password</label>
                <div className='relative'>
                  <input
                    onChange={(e)=>setPassword(e.target.value)}
                    value={password}
                    placeholder='••••••••'
                    className={`${inputClassName} pr-14`}
                    type={showPassword ? "text" : "password"}
                    required
                  />
                  <button
                    type='button'
                    onClick={()=>setShowPassword((prev)=>!prev)}
                    className='absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-zinc-500 hover:text-primary cursor-pointer'
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>
            </div>

            <button
              type='submit'
              disabled={isSubmitting}
              className='w-full py-3 rounded-xl bg-primary hover:bg-[#4e5ef0] disabled:opacity-60 text-white font-medium text-sm sm:text-base shadow-sm shadow-primary/25 transition-all cursor-pointer'
            >
              {isSubmitting ? 'Signing in...' : `Sign In as ${state}`}
            </button>

            {
              state === 'Admin'
              ? <p className='text-center text-xs sm:text-sm text-zinc-500'>Doctor Login? <span className='text-primary font-medium hover:underline cursor-pointer' onClick={()=>setState('Doctor')}>Click here</span></p>
              : <p className='text-center text-xs sm:text-sm text-zinc-500'>Admin Login? <span className='text-primary font-medium hover:underline cursor-pointer' onClick={()=>setState('Admin')}>Click here</span></p>
            }
          </div>
        </form>
    </div>
  )
}

export default Login
