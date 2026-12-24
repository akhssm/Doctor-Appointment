import React, { useContext } from 'react'
import Login from './pages/Login'
import { ToastContainer } from 'react-toastify'
import { AdminContext } from './context/AdminContext'
import Navbar from './components/Navbar'
import Sidebar from './components/Sidebar'
import { Navigate, Route, Routes } from 'react-router-dom'
import Dashboard from './pages/Admin/Dashboard'
import AllAppointments from './pages/Admin/AllAppointments'
import AddDoctor from './pages/Admin/AddDoctor'
import DoctorsList from './pages/Admin/DoctorsList'
import PatientsList from './pages/Admin/PatientsList'
import { DoctorContext } from './context/DoctorContext'
import DoctorDashboard from './pages/Doctor/DoctorDashboard'
import DoctorAppointments from './pages/Doctor/DoctorAppointments'
import DoctorProfile from './pages/Doctor/DoctorProfile'

const App = () => {
  const { aToken } = useContext(AdminContext)
  const { dToken } = useContext(DoctorContext)
  const defaultRoute = aToken ? '/admin-dashboard' : '/doctor-dashboard'

  return aToken || dToken ? (
    <div className='min-h-screen w-full overflow-x-clip bg-[#F1F4FF] flex flex-col'>
      <ToastContainer />
      <Navbar />
      <div className='flex-1 flex flex-col md:flex-row items-stretch w-full'>
        <Sidebar />
        <main className='flex-1 min-w-0 p-4 sm:p-6 lg:p-8'>
          <Routes>
            {/* Default Dashboard Route */}
            <Route path='/' element={<Navigate to={defaultRoute} replace />} />

            {/* Admin Routes */}
            <Route path='/admin-dashboard' element={<Dashboard />} />
            <Route path='/all-appointments' element={<AllAppointments />} />
            <Route path='/add-doctor' element={<AddDoctor />} />
            <Route path='/doctors-list' element={<DoctorsList />} />
            <Route path='/patients-list' element={<PatientsList />} />

            {/* Doctor Routes */}
            <Route path='/doctor-dashboard' element={<DoctorDashboard />} />
            <Route path='/doctor-appointments' element={<DoctorAppointments />} />
            <Route path='/doctor-profile' element={<DoctorProfile />} />

            {/* Fallback */}
            <Route path='*' element={<Navigate to={defaultRoute} replace />} />
          </Routes>
        </main>
      </div>
    </div>
  ) : (
    <>
      <Login />
      <ToastContainer />
    </>
  )
}

export default App
