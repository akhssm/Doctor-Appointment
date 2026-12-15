import React from 'react'
import { useContext } from 'react'
import { AdminContext } from '../../context/AdminContext'
import { useEffect } from 'react'
import { assets } from '../../assets/assets'
import { AppContext } from '../../context/AppContext'

const Dashboard = () => {

   const {aToken, getDashData, cancelAppointment, dashData} = useContext(AdminContext)

   const {slotDateFormat, currency} = useContext(AppContext)

   useEffect(() => {
     if (aToken) {
      getDashData()
     }
   }, [aToken])

  const stats = dashData
    ? [
        { icon: assets.doctor_icon, value: dashData.doctors, label: 'Doctors' },
        { icon: assets.appointments_icon, value: dashData.appointments, label: 'Appointments' },
        { icon: assets.patients_icon, value: dashData.patients, label: 'Patients' },
        { icon: assets.earning_icon, value: `${currency}${dashData.earnings ?? 0}`, label: 'Total Earnings' },
      ]
    : []

  return dashData && (
    <div className='flex-1 min-w-0 max-w-6xl p-4 sm:p-6'>

      <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4'>
        {stats.map((stat) => (
          <div
            key={stat.label}
            className='flex items-center gap-3 bg-white p-4 sm:p-5 rounded-lg border border-gray-200 shadow-xs cursor-pointer hover:shadow-md hover:-translate-y-0.5 transition-all'
          >
            <img className='w-12 sm:w-14 shrink-0' src={stat.icon} alt="" />
            <div className='min-w-0'>
              <p className='text-xl font-semibold text-gray-700 truncate'>{stat.value}</p>
              <p className='text-sm text-gray-400'>{stat.label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className='bg-white mt-6 rounded-lg border border-gray-200 shadow-xs overflow-hidden'>

        <div className='flex items-center justify-between px-5 sm:px-6 py-4 border-b border-gray-200 bg-gray-50/70'>
          <div className='flex items-center gap-2.5'>
            <img className='w-5' src={assets.list_icon} alt="" />
            <p className='font-semibold text-gray-700'>Latest Bookings</p>
          </div>
          <span className='text-xs text-gray-400'>{dashData.latestAppointments.length} recent</span>
        </div>

        <div className='divide-y divide-gray-100 max-h-[55vh] overflow-y-auto'>
          {
            dashData.latestAppointments.map((item, index)=>(
              <div className='flex items-center px-5 sm:px-6 py-3.5 gap-4 hover:bg-gray-50 transition-colors' key={item._id || index}>
                <img className='rounded-full w-10 h-10 object-cover bg-indigo-50 shrink-0' src={item.docData.image} alt="" />
                <div className='flex-1 min-w-0 text-sm'>
                  <p className='text-gray-800 font-medium truncate'>{item.docData.name}</p>
                  <p className='text-gray-500 text-xs mt-0.5'>{slotDateFormat(item.slotDate)} | {item.slotTime}</p>
                </div>
                <p className='hidden sm:block text-sm font-medium text-gray-600'>{currency}{item.amount}</p>
                {
                  item.cancelled
                    ? <p className='text-red-400 text-xs font-medium min-w-20 text-right'>Cancelled</p>
                    : item.isCompleted
                      ? <p className='text-green-500 text-xs font-medium min-w-20 text-right'>Completed</p> 
                      : <img onClick={()=>cancelAppointment(item._id)} className='w-9 cursor-pointer hover:scale-105 transition-transform' src={assets.cancel_icon} alt="" />
                }
              </div>
            ))
          }
        </div>

      </div>

    </div>
  )
}

export default Dashboard
