import React, { useContext, useEffect, useState } from 'react'
import { AppContext } from '../context/AppContext'
import { assets } from '../assets/assets'
import axios from 'axios'
import { toast } from 'react-toastify'
import { useNavigate } from 'react-router-dom'

const getPasswordStrength = (value) => {
  if (!value) {
    return { score: 0, label: 'Enter at least 8 characters', color: 'bg-zinc-200', textColor: 'text-zinc-400' }
  }
  if (value.length < 8) {
    return { score: 1, label: 'Too short (minimum 8 characters)', color: 'bg-rose-400', textColor: 'text-rose-500' }
  }
  const hasUpperAndNumber = /[A-Z]/.test(value) && /\d/.test(value)
  if (hasUpperAndNumber) {
    return { score: 3, label: 'Strong password', color: 'bg-emerald-500', textColor: 'text-emerald-600' }
  }
  return { score: 2, label: 'Good password', color: 'bg-amber-400', textColor: 'text-amber-600' }
}

const Login = () => {

  const { backendurl, token, setToken, userData } = useContext(AppContext)
  const navigate = useNavigate()

  const [state, setState] = useState('Sign-Up')

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const passwordStrength = getPasswordStrength(password)

  const onSubmitHandler = async (e) => {
    e.preventDefault()
    if (isSubmitting) return

    setIsSubmitting(true)
    try {

      if (state === 'Sign-Up') {
        const {data} = await axios.post(backendurl + '/api/user/register', { name, password, email })
        if (data.success) {
          localStorage.setItem('token', data.token)
          setToken(data.token)
        } else {
          toast.error(data.message)
        }

      } else {

        const {data} = await axios.post(backendurl + '/api/user/login', {password, email})
        if (data.success) {
          localStorage.setItem('token', data.token)
          setToken(data.token)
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

  useEffect(() => {
    if (token && userData) {
      navigate('/')
    }
  }, [token, userData, navigate])

  const inputClassName =
    'w-full rounded-xl border border-zinc-200 bg-zinc-50/70 px-3.5 py-2.5 text-sm text-zinc-800 placeholder:text-zinc-400 focus:bg-white focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all'

  return (
    <div className='min-h-screen w-full grid grid-cols-1 md:grid-cols-12 bg-[#F8F9FD]'>
      {/* -------- Left Brand Panel -------- */}
      <div className='hidden md:flex md:col-span-5 bg-gradient-to-br from-primary via-[#5664f5] to-[#4350d8] text-white p-10 lg:p-14 flex-col justify-between relative overflow-hidden'>
        <div className='absolute -right-14 -top-14 w-64 h-64 rounded-full bg-white/10 pointer-events-none' />
        <div className='absolute -left-14 -bottom-16 w-72 h-72 rounded-full bg-white/10 pointer-events-none' />

        <div className='relative z-10'>
          <div className='inline-flex items-center bg-white/95 px-4 py-2.5 rounded-xl shadow-sm'>
            <img className='h-8 w-auto' src={assets.logo} alt="MediCura" />
          </div>
        </div>

        <div className='relative z-10 space-y-6 my-8 max-w-md'>
          <span className='inline-flex items-center gap-2 text-xs font-medium px-3.5 py-1.5 rounded-full bg-white/15'>
            <span className='w-2 h-2 rounded-full bg-emerald-300' />
            100+ Verified Specialists Online
          </span>
          <h1 className='text-3xl lg:text-4xl font-semibold leading-tight'>
            Healthcare appointments made effortless.
          </h1>
          <p className='text-sm lg:text-base text-indigo-100 leading-relaxed'>
            Browse specialists by category, pick a real-time slot, and pay securely online with instant confirmation.
          </p>
          <div className='grid grid-cols-2 gap-4 pt-2'>
            <div className='rounded-2xl bg-white/12 p-4'>
              <p className='text-2xl font-semibold'>24/7</p>
              <p className='text-xs text-indigo-100 mt-1'>Instant Slot Booking</p>
            </div>
            <div className='rounded-2xl bg-white/12 p-4'>
              <p className='text-2xl font-semibold'>4.9★</p>
              <p className='text-xs text-indigo-100 mt-1'>Trusted Patient Care</p>
            </div>
          </div>
        </div>

        <p className='relative z-10 text-xs text-indigo-100'>
          Protected by JWT encryption &amp; secure Stripe checkout
        </p>
      </div>

      {/* -------- Right Auth Form -------- */}
      <form onSubmit={onSubmitHandler} className='md:col-span-7 min-h-screen px-5 py-10 sm:px-10 lg:px-16 flex flex-col justify-center bg-gradient-to-br from-[#F8F9FD] via-[#F2F3FF] to-[#E8EBFF] relative overflow-hidden'>
        <div className='absolute -top-20 -right-20 w-72 h-72 rounded-full bg-primary/10 blur-3xl pointer-events-none' />
        <div className='absolute -bottom-20 -left-16 w-72 h-72 rounded-full bg-primary/10 blur-3xl pointer-events-none' />

        <div className='relative z-10 max-w-md w-full mx-auto space-y-6 bg-white/95 backdrop-blur-xs border border-indigo-100 rounded-3xl p-7 sm:p-9 shadow-xl shadow-primary/10'>
          <div className='md:hidden'>
            <img className='h-8 w-auto mb-2' src={assets.logo} alt="MediCura" />
          </div>

            <div>
              <h2 className='text-2xl font-semibold text-zinc-900 tracking-tight'>
                {state === 'Sign-Up' ? 'Create your patient account' : 'Welcome back'}
              </h2>
              <p className='text-sm text-zinc-500 mt-1'>
                {state === 'Sign-Up'
                  ? 'Sign up to book appointments with trusted specialists.'
                  : 'Sign in to manage your upcoming visits and bookings.'}
              </p>
            </div>

            {/* Mode Switcher */}
            <div className='grid grid-cols-2 bg-zinc-100 p-1 rounded-xl'>
              <button
                type='button'
                onClick={()=>setState('Sign-Up')}
                className={`py-2 rounded-lg text-xs sm:text-sm font-medium transition-all cursor-pointer ${state === 'Sign-Up' ? 'bg-white text-primary shadow-xs' : 'text-zinc-500 hover:text-zinc-700'}`}
              >
                Create Account
              </button>
              <button
                type='button'
                onClick={()=>setState('Login')}
                className={`py-2 rounded-lg text-xs sm:text-sm font-medium transition-all cursor-pointer ${state === 'Login' ? 'bg-white text-primary shadow-xs' : 'text-zinc-500 hover:text-zinc-700'}`}
              >
                Login
              </button>
            </div>

            <div className='space-y-4'>
              {
                state === 'Sign-Up' && (
                  <div>
                    <label className='block text-xs font-medium text-zinc-700 mb-1.5'>Full Name</label>
                    <input
                      className={inputClassName}
                      type="text"
                      placeholder='Enter your full name'
                      onChange={(e)=>setName(e.target.value)}
                      value={name}
                      required
                    />
                  </div>
                )
              }

              <div>
                <label className='block text-xs font-medium text-zinc-700 mb-1.5'>Email Address</label>
                <input
                  className={inputClassName}
                  type="email"
                  placeholder='you@example.com'
                  onChange={(e)=>setEmail(e.target.value)}
                  value={email}
                  required
                />
              </div>

              <div>
                <div className='flex items-center justify-between mb-1.5'>
                  <label className='block text-xs font-medium text-zinc-700'>Password</label>
                  {state === 'Sign-Up' && <span className='text-xs text-zinc-400'>Min. 8 characters</span>}
                </div>
                <div className='relative'>
                  <input
                    className={`${inputClassName} pr-14`}
                    type={showPassword ? "text" : "password"}
                    placeholder='••••••••'
                    onChange={(e)=>setPassword(e.target.value)}
                    value={password}
                    minLength={state === 'Sign-Up' ? 8 : undefined}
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

                {
                  state === 'Sign-Up' && (
                    <div className='mt-2 space-y-1'>
                      <div className='grid grid-cols-3 gap-1.5'>
                        <div className={`h-1.5 rounded-full transition-colors ${passwordStrength.score >= 1 ? passwordStrength.color : 'bg-zinc-200'}`} />
                        <div className={`h-1.5 rounded-full transition-colors ${passwordStrength.score >= 2 ? passwordStrength.color : 'bg-zinc-200'}`} />
                        <div className={`h-1.5 rounded-full transition-colors ${passwordStrength.score >= 3 ? passwordStrength.color : 'bg-zinc-200'}`} />
                      </div>
                      <p className={`text-xs ${passwordStrength.textColor}`}>{passwordStrength.label}</p>
                    </div>
                  )
                }
              </div>
            </div>

            <button
              type='submit'
              disabled={isSubmitting}
              className='w-full py-3 rounded-xl bg-primary hover:bg-[#4e5ef0] disabled:opacity-60 text-white font-medium text-sm sm:text-base shadow-sm shadow-primary/25 transition-all cursor-pointer'
            >
              {isSubmitting ? 'Please wait...' : state === 'Sign-Up' ? 'Create Account' : 'Sign In to MediCura'}
            </button>

            {
              state === 'Sign-Up'
              ? <p className='text-center text-xs sm:text-sm text-zinc-500'>Already have an account? <span onClick={()=>setState('Login')} className='text-primary font-medium hover:underline cursor-pointer'>Login here</span></p>
              : <p className='text-center text-xs sm:text-sm text-zinc-500'>New to MediCura? <span onClick={()=>setState('Sign-Up')} className='text-primary font-medium hover:underline cursor-pointer'>Create an account</span></p>
            }
          </div>
        </form>
    </div>
  )
}

export default Login
