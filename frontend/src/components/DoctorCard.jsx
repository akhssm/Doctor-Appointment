import React from 'react'
import { useNavigate } from 'react-router-dom'

export const HeartIcon = ({ filled = false, className = 'w-3.5 h-3.5' }) => (
  <svg
    className={className}
    fill={filled ? 'currentColor' : 'none'}
    stroke='currentColor'
    strokeWidth='2'
    viewBox='0 0 24 24'
  >
    <path
      strokeLinecap='round'
      strokeLinejoin='round'
      d='M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z'
    />
  </svg>
)

/** Shared doctor card with clean corner badges, favorite toggle, star rating, and booking link. */
const DoctorCard = ({ doctor, currencySymbol, isFavorite = false, onToggleFavorite, showTopRatedBadge = false }) => {
  const navigate = useNavigate()
  const hasReviews = Number(doctor.reviewCount) > 0

  const handleFavoriteClick = (e) => {
    e.stopPropagation()
    if (onToggleFavorite) {
      onToggleFavorite(doctor._id)
    }
  }

  return (
    <div
      onClick={() => { navigate(`/appointment/${doctor._id}`); scrollTo(0, 0) }}
      className='group bg-white border border-indigo-100 rounded-2xl overflow-hidden shadow-xs hover:shadow-md hover:border-primary/40 hover:-translate-y-1.5 transition-all duration-300 cursor-pointer flex flex-col'
    >
      <div className='relative bg-[#F2F3FF] overflow-hidden'>
        <img
          className='w-full aspect-square object-cover object-top group-hover:scale-103 transition-transform duration-300'
          src={doctor.image}
          alt={doctor.name}
        />

        <span
          className={`absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-white/95 shadow-xs ${doctor.available ? 'text-emerald-600' : 'text-gray-500'}`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${doctor.available ? 'bg-emerald-500' : 'bg-gray-400'}`} />
          {doctor.available ? 'Available' : 'Not Available'}
        </span>

        {onToggleFavorite && (
          <button
            type='button'
            onClick={handleFavoriteClick}
            aria-label={isFavorite ? `Remove ${doctor.name} from saved doctors` : `Save ${doctor.name}`}
            title={isFavorite ? 'Remove from saved' : 'Save doctor'}
            className={`absolute top-2.5 right-2.5 w-7 h-7 rounded-full flex items-center justify-center shadow-xs transition-all cursor-pointer border ${
              isFavorite
                ? 'bg-rose-500 border-rose-500 text-white'
                : 'bg-white/95 border-indigo-100 text-gray-400 hover:text-rose-500'
            }`}
          >
            <HeartIcon filled={isFavorite} />
          </button>
        )}

        {showTopRatedBadge && (
          <span className='absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50/95 text-amber-700 border border-amber-200/80 shadow-xs'>
            ★ Top Rated
          </span>
        )}
      </div>

      <div className='p-3.5 flex-1 flex flex-col justify-between gap-2.5'>
        <div>
          <p className='text-gray-900 text-sm sm:text-base font-semibold group-hover:text-primary transition-colors truncate'>
            {doctor.name}
          </p>
          <div className='flex items-center justify-between gap-2 mt-0.5'>
            <p className='text-gray-500 text-xs truncate'>{doctor.speciality}</p>
            <span className='inline-flex items-center gap-0.5 text-[11px] font-semibold text-amber-600 shrink-0'>
              ★ {hasReviews ? Number(doctor.averageRating).toFixed(1) : 'New'}
            </span>
          </div>
        </div>

        <div className='flex items-center justify-between pt-2 border-t border-indigo-50 text-xs'>
          <span className='text-gray-500 truncate'>
            {doctor.experience}
            {hasReviews ? ` · ${doctor.reviewCount} rev` : ''}
          </span>
          <span className='font-semibold text-primary shrink-0'>
            {currencySymbol}{doctor.fees} · Book →
          </span>
        </div>
      </div>
    </div>
  )
}

export default DoctorCard
