export const DAYS_OF_WEEK = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT']

const MONTHS = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** Format stored D_M_YYYY keys into readable dates like "24 Dec 2026". */
export const formatSlotDate = (slotDate = '') => {
  const parts = String(slotDate).split('_')
  if (parts.length < 3) return slotDate
  return `${parts[0]} ${MONTHS[Number(parts[1])] || parts[1]} ${parts[2]}`
}

/** Generate 7 upcoming days of unbooked 30-minute consultation slots for a doctor. */
export const buildUpcomingDays = (slotsBooked = {}) => {
  const today = new Date()
  const days = []

  for (let i = 0; i < 7; i++) {
    const dayBase = new Date(today)
    dayBase.setDate(today.getDate() + i)
    dayBase.setHours(0, 0, 0, 0)

    const currentDate = new Date(today)
    currentDate.setDate(today.getDate() + i)

    const endTime = new Date(today)
    endTime.setDate(today.getDate() + i)
    endTime.setHours(21, 0, 0, 0)

    if (i === 0) {
      currentDate.setHours(currentDate.getHours() > 10 ? currentDate.getHours() + 1 : 10)
      currentDate.setMinutes(currentDate.getMinutes() > 30 ? 30 : 0, 0, 0)
    } else {
      currentDate.setHours(10, 0, 0, 0)
    }

    const slotDateKey = `${dayBase.getDate()}_${dayBase.getMonth() + 1}_${dayBase.getFullYear()}`
    const bookedForDay = Array.isArray(slotsBooked[slotDateKey]) ? slotsBooked[slotDateKey] : []
    const timeSlots = []

    while (currentDate < endTime) {
      const formattedTime = currentDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      if (!bookedForDay.includes(formattedTime)) {
        timeSlots.push({
          datetime: new Date(currentDate),
          time: formattedTime,
        })
      }
      currentDate.setMinutes(currentDate.getMinutes() + 30)
    }

    days.push({ dateObj: dayBase, slotDateKey, slots: timeSlots })
  }

  return days
}

/** Group slot objects into Morning, Afternoon, and Evening buckets. */
export const groupSlotsByPeriod = (slots = []) => [
  { title: 'Morning', items: slots.filter((s) => s.datetime.getHours() < 12) },
  { title: 'Afternoon', items: slots.filter((s) => s.datetime.getHours() >= 12 && s.datetime.getHours() < 17) },
  { title: 'Evening', items: slots.filter((s) => s.datetime.getHours() >= 17) },
]

const SPECIALITY_SYMPTOMS = {
  'general physician': [
    'Fever & Chills',
    'Cold & Cough',
    'Body Ache / Fatigue',
    'Routine Health Checkup',
    'Blood Pressure / Sugar Check',
    'Prescription Renewal',
  ],
  gynecologist: [
    'Routine Wellness Exam',
    'Irregular Cycles',
    'PCOS / Hormonal Concern',
    'Prenatal Checkup',
    'Pelvic Pain',
    'Follow-up Consultation',
  ],
  dermatologist: [
    'Acne & Breakouts',
    'Skin Rash / Allergy',
    'Hair Fall / Scalp Issue',
    'Eczema / Dryness',
    'Mole / Pigmentation Check',
    'Skincare Follow-up',
  ],
  pediatricians: [
    'Child Fever / Cold',
    'Vaccination / Immunization',
    'Growth & Nutrition Check',
    'Ear / Throat Infection',
    'Allergy / Skin Rash',
    'Routine Pediatric Visit',
  ],
  neurologist: [
    'Migraine / Frequent Headache',
    'Dizziness / Vertigo',
    'Numbness / Tingling',
    'Sleep Disorder',
    'Memory / Nerve Evaluation',
    'Follow-up Consultation',
  ],
  gastroenterologist: [
    'Acidity / Acid Reflux',
    'Abdominal Pain / Bloating',
    'Indigestion / Nausea',
    'Bowel Habit Changes',
    'Liver / Ulcer Follow-up',
    'Diet & Gut Consultation',
  ],
  cardiologist: [
    'Chest Pain / Tightness',
    'High Blood Pressure',
    'Palpitations / Irregular Beat',
    'Shortness of Breath',
    'ECG / Cholesterol Review',
    'Preventive Heart Checkup',
  ],
  orthopedic: [
    'Knee / Joint Pain',
    'Back or Neck Pain',
    'Sports / Ligament Injury',
    'Fracture / Cast Follow-up',
    'Shoulder / Muscle Stiffness',
    'Posture & Mobility Review',
  ],
  psychiatrist: [
    'Anxiety / Stress Management',
    'Low Mood / Depression',
    'Sleep / Insomnia Issues',
    'Panic / Focus Evaluation',
    'Medication Review',
    'Counseling Follow-up',
  ],
  ophthalmologist: [
    'Blurred Vision / Eye Strain',
    'Vision / Glasses Checkup',
    'Redness / Dry Eyes',
    'Eye Pain / Itching',
    'Cataract / Retina Screening',
    'Post-Surgery Follow-up',
  ],
  'ent specialist': [
    'Ear Pain / Hearing Issue',
    'Sinus / Nasal Congestion',
    'Sore Throat / Tonsillitis',
    'Vertigo / Balance Issue',
    'Snoring / Allergy Check',
    'Voice / Throat Follow-up',
  ],
  dentist: [
    'Toothache / Sensitivity',
    'Dental Cleaning & Scaling',
    'Cavity / Filling Check',
    'Gum Bleeding / Swelling',
    'Wisdom Tooth / Braces Consult',
    'Routine Dental Checkup',
  ],
}

const DEFAULT_SYMPTOMS = [
  'Routine Checkup',
  'Follow-up Visit',
  'Second Opinion',
  'Test Results Review',
  'Prescription Renewal',
]

/** Return clinically relevant quick-select symptoms/reasons for a doctor's speciality. */
export const getSymptomsForSpeciality = (speciality = '') => {
  const key = String(speciality).trim().toLowerCase()
  return SPECIALITY_SYMPTOMS[key] || DEFAULT_SYMPTOMS
}
