import React, { useContext } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import Home from './pages/Home'
import Doctors from './pages/Doctors'
import Login from './pages/Login'
import About from './pages/About'
import Contact from './pages/Contact'
import MyProfile from './pages/MyProfile'
import MyAppointments from './pages/MyAppointments'
import Appointment from './pages/Appointment'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import { ToastContainer } from 'react-toastify'
import { AppContext } from './context/AppContext'
import { assets } from './assets/assets'

const App = () => {
  const { token, isCheckingAuth } = useContext(AppContext)

  if (isCheckingAuth) {
    return (
      <div className='min-h-screen w-full flex flex-col items-center justify-center gap-3 bg-[#F1F4FF]'>
        <img className='h-9 w-auto animate-pulse' src={assets.logo} alt="MediCura" />
        <p className='text-sm text-slate-700'>Loading your session...</p>
      </div>
    )
  }

  return token ? (
    <div className='min-h-screen w-full overflow-x-clip bg-[#F1F4FF] flex flex-col'>
      <ToastContainer />
      <Navbar />
      <main className='flex-1 min-w-0 w-full px-4 sm:px-8 lg:px-10 py-6'>
        <Routes>
          <Route path='/' element={<Home />} />
          <Route path='/doctors' element={<Doctors />} />
          <Route path='/doctors/:speciality' element={<Doctors />} />
          <Route path='/login' element={<Navigate to='/' replace />} />
          <Route path='/about' element={<About />} />
          <Route path='/contact' element={<Contact />} />
          <Route path='/my-profile' element={<MyProfile />} />
          <Route path='/my-appointments' element={<MyAppointments />} />
          <Route path='/appointment/:docId' element={<Appointment />} />
          <Route path='*' element={<Navigate to='/' replace />} />
        </Routes>
      </main>
      <Footer />
    </div>
  ) : (
    <>
      <ToastContainer />
      <Login />
    </>
  )
}

export default App
