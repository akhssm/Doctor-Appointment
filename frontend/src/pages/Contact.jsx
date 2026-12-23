import React, { useContext, useRef, useState } from 'react'
import { toast } from 'react-toastify'
import { assets } from '../assets/assets'
import { AppContext } from '../context/AppContext'

const Contact = () => {
  const { userData } = useContext(AppContext)
  const messageRef = useRef(null)

  const [name, setName] = useState(userData?.name || '')
  const [email, setEmail] = useState(userData?.email || '')
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!name.trim() || !email.trim() || !message.trim()) {
      return toast.error('Please fill in your name, email, and message.')
    }
    toast.success('Thank you! Your message has been received by MediCura support.')
    setSubject('')
    setMessage('')
  }

  const handleCareerClick = () => {
    setSubject('Career Inquiry at MediCura')
    messageRef.current?.focus()
    toast.info('Fill out the form to send your career inquiry to our team.')
  }

  const inputClassName =
    'w-full rounded-xl border border-indigo-100 bg-[#F8FAFF] px-3.5 py-2.5 text-sm text-gray-800 placeholder:text-gray-400 focus:bg-white focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all'

  return (
    <div className='space-y-6 py-2'>
      {/* -------- Page Header -------- */}
      <div className='text-center space-y-2'>
        <span className='inline-block text-xs font-semibold uppercase tracking-wider text-primary bg-white/90 border border-indigo-100 px-3.5 py-1 rounded-full'>
          Contact Us
        </span>
        <h1 className='text-2xl sm:text-3xl font-semibold text-gray-900'>
          Get in Touch With MediCura
        </h1>
        <p className='text-sm text-gray-600 max-w-xl mx-auto'>
          Reach our clinic support desk, visit our office, or send us a message directly.
        </p>
      </div>

      {/* -------- Top 3 Contact Tiles -------- */}
      <div className='grid grid-cols-1 md:grid-cols-3 gap-4'>
        <a
          href='tel:+919876543210'
          className='bg-white border border-indigo-100 rounded-2xl p-5 shadow-xs hover:border-primary/40 transition-all space-y-1.5 block'
        >
          <p className='text-xs font-bold uppercase tracking-wider text-primary'>Phone Support</p>
          <p className='text-base font-semibold text-gray-900'>+91 9876543210</p>
          <p className='text-xs text-gray-500'>Mon – Sat · 8:00 AM – 8:00 PM</p>
        </a>

        <a
          href='mailto:medicura@gmail.com'
          className='bg-white border border-indigo-100 rounded-2xl p-5 shadow-xs hover:border-primary/40 transition-all space-y-1.5 block'
        >
          <p className='text-xs font-bold uppercase tracking-wider text-primary'>Email Desk</p>
          <p className='text-base font-semibold text-gray-900'>medicura@gmail.com</p>
          <p className='text-xs text-gray-500'>Replies within 24 hours</p>
        </a>

        <div className='bg-white border border-indigo-100 rounded-2xl p-5 shadow-xs space-y-1.5'>
          <p className='text-xs font-bold uppercase tracking-wider text-primary'>Clinic Office</p>
          <p className='text-base font-semibold text-gray-900'>Suite 350, Richmond</p>
          <p className='text-xs text-gray-500'>54709 Willms Station</p>
        </div>
      </div>

      {/* -------- Photo + Careers & Inquiry Form Split -------- */}
      <div className='bg-white border border-indigo-100 rounded-3xl p-6 sm:p-8 shadow-xs grid grid-cols-1 md:grid-cols-12 gap-8 items-center'>
        <div className='md:col-span-5 space-y-4'>
          <div className='rounded-2xl overflow-hidden bg-[#F2F3FF] border border-indigo-100'>
            <img
              className='w-full max-h-[300px] object-cover'
              src={assets.contact_image}
              alt="MediCura clinic support"
            />
          </div>

          <div className='rounded-2xl bg-gradient-to-br from-primary to-[#4350d8] text-white p-5 space-y-2.5'>
            <p className='text-xs font-bold uppercase tracking-wider text-indigo-100'>
              Careers at MediCura
            </p>
            <p className='text-xs sm:text-sm text-indigo-50 leading-relaxed'>
              Join our growing network of specialists and patient care coordinators.
            </p>
            <button
              type='button'
              onClick={handleCareerClick}
              className='px-5 py-2 rounded-full bg-white text-primary text-xs font-semibold hover:scale-103 transition-transform cursor-pointer'
            >
              View Careers →
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className='md:col-span-7 space-y-4'>
          <div>
            <h2 className='text-lg sm:text-xl font-semibold text-gray-900'>Send Us a Message</h2>
            <p className='text-xs sm:text-sm text-gray-500 mt-0.5'>
              Questions about appointments, billing, or specialists? Our support team responds quickly.
            </p>
          </div>

          <div className='grid grid-cols-1 sm:grid-cols-2 gap-3.5'>
            <div>
              <label className='block text-xs font-semibold text-gray-700 mb-1'>Full Name</label>
              <input
                type='text'
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder='Your name'
                className={inputClassName}
                required
              />
            </div>
            <div>
              <label className='block text-xs font-semibold text-gray-700 mb-1'>Email Address</label>
              <input
                type='email'
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder='you@example.com'
                className={inputClassName}
                required
              />
            </div>
          </div>

          <div>
            <label className='block text-xs font-semibold text-gray-700 mb-1'>Subject</label>
            <input
              type='text'
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder='Appointment help / Feedback'
              className={inputClassName}
            />
          </div>

          <div>
            <label className='block text-xs font-semibold text-gray-700 mb-1'>Message</label>
            <textarea
              ref={messageRef}
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder='How can our care team help you today?'
              className={inputClassName}
              required
            />
          </div>

          <button
            type='submit'
            className='w-full py-3 rounded-xl bg-primary hover:bg-[#4e5ef0] text-white text-sm font-semibold shadow-xs transition-colors cursor-pointer'
          >
            Send Message →
          </button>
        </form>
      </div>
    </div>
  )
}

export default Contact
