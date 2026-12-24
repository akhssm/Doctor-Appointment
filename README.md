# 🩺 Doctor Appointment Booking Platform

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Express_5-339933?logo=nodedotjs&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose_9-47A248?logo=mongodb&logoColor=white)
![Stripe](https://img.shields.io/badge/Payments-Stripe-635BFF?logo=stripe&logoColor=white)
![Cloudinary](https://img.shields.io/badge/Media-Cloudinary-3448C5?logo=cloudinary&logoColor=white)
![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)

A full-stack **MERN (MongoDB, Express.js, React, Node.js)** healthcare scheduling platform built around **three role-separated portals** (**Patient**, **Doctor**, and **Admin**) with atomic slot booking, cross-portal profile/photo synchronization, e-prescriptions, verified doctor reviews, revenue analytics, Cloudinary uploads, and **Stripe Checkout + Webhook** verification.

---

## 🚀 Live Demo

| Portal | Live URL | Access Role |
| :--- | :--- | :--- |
| 🌐 **Patient Portal** | https://doctor-appointment-frontend-qbpv.onrender.com/ | Patients |
| 👨‍⚕️ **Admin & Doctor Portal** | https://doctor-appointment-admin-imam.onrender.com | Doctors & Administrators |

---

## 🏗️ Engineering Highlights

- **🔐 Role-Isolated Three-Portal Architecture:** Separate JWT role claims (`user`, `doctor`, `admin`) with `7d` token expiration and dedicated route middlewares (`authUser`, `authDoctor`, `authAdmin`).
- **⚛️ Atomic Slot Locking & Rollback:** Booking and rescheduling validate date/time keys against injection and claim doctor slots atomically via MongoDB `$ne` + `$addToSet` with automatic `$pull` rollback if booking persistence fails.
- **🔄 Cross-Portal Snapshot Synchronization:** Patient and doctor profile/avatar edits (`userController` and `doctorController`) propagate cleanly into embedded appointment documents via `backend/utils/enrichAppointments.js` across Patient, Doctor, and Admin views.
- **💳 Stripe Checkout + Webhook Confirmation:** Checkout sessions store `stripeSessionId`, verify `payment_status === "paid"` server-side, and support an async raw-body webhook (`POST /api/webhook/stripe`) with signature verification.
- **🛡️ API Hardening & Automated Tests:** Enforces a CORS allowlist, security headers, sliding-window auth/API rate limiting, `5 MB` image-type upload guards, and an automated `node --test` suite.

---

## 🛠️ Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **🎨 Frontend & Admin UI** | React 19, Vite 7, Tailwind CSS v4 (`@tailwindcss/vite`), React Router DOM v7, Axios, React Toastify |
| **⚙️ Backend API** | Node.js, Express 5, Mongoose 9, JWT (`jsonwebtoken`), `bcrypt`, `multer`, `validator` |
| **🧪 Testing** | Node Test Runner (`node --test`) |
| **🗄️ Database & Storage** | MongoDB, Cloudinary |
| **💳 Payments** | Stripe Checkout & Webhooks |
| **☁️ Deployment** | Render |

---

## ✨ Key Features by Portal

### 👤 Patient Portal (`frontend/`)
- **🔒 Auth & Account Security:** Login/Register onboarding plus inline **Change Password** (`MyProfile.jsx`) verified with `bcrypt`.
- **🩺 12-Speciality Showcase & Directory:** Featured top specialists on Home and a responsive 5-column `Doctors` directory with live search, speciality & availability filters, **Saved Doctors** bookmarking (`?saved=1`), and sorting (**Highest Rated**, **Most Experienced**, **Fee Low/High**).
- **📅 Smart Slot Booking:** 7-day slot grid grouped by Morning/Afternoon/Evening, **In-Clinic / Video Consultation** selector, speciality-specific toggleable symptom chips, and live summary.
- **🔁 Post-Booking Actions:** **Reschedule Slot** atomically, pay via Stripe, view/print **PDF Payment Receipts**, read doctor **Consultation Notes & Prescriptions**, and submit **Verified 1–5 Star Reviews** after completed visits.
- **🖼️ Profile & Click-to-Upload Avatar:** Instant Cloudinary photo upload and structured profile editing.

### 👨‍⚕️ Doctor Portal (`admin/` — Doctor Role)
- **📈 Doctor Dashboard:** Earnings donut chart, appointment status breakdown, quick availability toggle, verified rating badge, and **Visit Mode / Symptoms** previews in Latest Bookings.
- **📋 Clinical Queue & E-Prescription Drawer:** Searchable, status/payment-filterable queue with CSV export and a slide-over **Consultation Details, E-Prescription & Patient History Drawer** (diagnosis notes, medications `Rx`, follow-up date, patient symptoms, and past visits with that doctor).
- **🪪 Profile, Reviews & Security:** Two-column doctor profile with instant photo upload, fee/address/bio/availability editing, **Patient Feedback** cards, and **Change Password**.

### 👨‍💼 Admin Portal (`admin/` — Admin Role)
- **📊 Date-Filtered Revenue & Operations Dashboard:** Filterable across **All Time / 30 Days / 7 Days / Today**, featuring speciality & payment revenue donut charts, KPI cards, and a **Refunds Pending** alert pill.
- **🗂️ Global Appointments & Refund Tracking:** Searchable appointment table with `Refund Due` filtering, `Mark Refunded` controls for paid cancellations, `Video`/`Clinic` & `Rx` indicators, and CSV export.
- **➕ Doctor Lifecycle CRUD:** Add doctors via the sidebar, toggle availability, edit profiles/fees/bios/portraits, reset doctor passwords, and safely remove inactive doctors (`DoctorsList.jsx`).
- **👥 Patients Directory:** Registered patient overview (`/patients-list`) with activity filters (`With Bookings` / `No Bookings Yet`), contact details, booking summaries, lifetime spend, and CSV export.

---

## 🔌 API Endpoints Reference

| Prefix | Auth / Middleware | Endpoints |
| :--- | :--- | :--- |
| `/api/user` | Public / `authUser` | `POST /register`, `POST /login`, `GET /get-profile`, `POST /update-profile`, `POST /change-password`, `POST /toggle-favorite`, `POST /book-appointment`, `GET /appointments`, `POST /cancel-appointment`, `POST /reschedule-appointment`, `POST /submit-review`, `POST /payment-stripe`, `POST /verify-stripe` |
| `/api/doctor` | Public / `authDoctor` | `GET /list`, `POST /login`, `GET /appointments`, `POST /complete-appointment`, `POST /cancel-appointment`, `POST /save-prescription`, `POST /change-password`, `GET /dashboard`, `GET /profile`, `POST /update-profile` |
| `/api/admin` | Public / `authAdmin` | `POST /login`, `POST /add-doctor`, `POST /all-doctors`, `POST /update-doctor`, `POST /delete-doctor`, `GET /patients`, `POST /change-availability`, `GET /appointments`, `POST /cancel-appointment`, `POST /refund-appointment`, `GET /dashboard` |
| `/api/webhook` | Raw body / Stripe Signature | `POST /stripe` |

---

## 📂 Project Structure

```text
Doctor-Appointment/
├── admin/                          # Staff Portal (Admin & Doctor views)
│   ├── public/favicon.svg
│   └── src/
│       ├── components/             # Navbar, Sidebar
│       ├── context/                # AdminContext, DoctorContext, AppContext
│       ├── utils/                  # adminConstants.js (specialities & CSV export)
│       └── pages/
│           ├── Admin/              # Dashboard, AllAppointments, AddDoctor, DoctorsList, PatientsList
│           ├── Doctor/             # DoctorDashboard, DoctorAppointments, DoctorProfile
│           └── Login.jsx           # Role-switched Admin / Doctor login
├── backend/                        # Express 5 REST API, MongoDB & automated tests
│   ├── config/                     # mongodb.js, cloudinary.js
│   ├── controllers/                # adminController, doctorController, userController
│   ├── middlewares/                # authAdmin, authDoctor, authUser, multer, security
│   ├── models/                     # appointmentModel, doctorModel, userModel
│   ├── routes/                     # adminRoute, doctorRoute, userRoute
│   ├── tests/                      # security-and-auth.test.js, booking-and-sync.test.js
│   ├── utils/                      # enrichAppointments.js
│   └── server.js
└── frontend/                       # Patient Portal
    ├── public/favicon.svg
    └── src/
        ├── components/             # DoctorCard, Navbar, Header, Footer, SpecialityMenu, TopDoctors, RelatedDoctors, Banner
        ├── context/                # AppContext
        ├── utils/                  # slotUtils.js (slot builder & speciality symptom mapping)
        └── pages/                  # Home, Doctors, Appointment, About, Contact, Login, MyProfile, MyAppointments
```

---

## ⚙️ Local Setup

### 1️⃣ Clone & Install Dependencies

```bash
git clone https://github.com/akhssm/Doctor-Appointment.git
cd Doctor-Appointment

npm --prefix backend install
npm --prefix frontend install
npm --prefix admin install
```

### 2️⃣ Configure Environment Variables

**🔑 `backend/.env`**
```env
PORT=4000
MONGODB_URI=your_mongodb_connection_string
CLOUDINARY_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_SECRET_KEY=your_cloudinary_secret_key
ADMIN_EMAIL=your_admin_email
ADMIN_PASSWORD=your_admin_password
JWT_SECRET_KEY=your_jwt_secret_key
STRIPE_SECRET_KEY=your_stripe_secret_key
STRIPE_WEBHOOK_SECRET=your_stripe_webhook_signing_secret
FRONTEND_URL=http://localhost:5173
ADMIN_URL=http://localhost:5174
ALLOWED_ORIGINS=http://localhost:5173,http://localhost:5174
```

**🔑 `frontend/.env` and `admin/.env`**
```env
VITE_BACKEND_URL=http://localhost:4000
```

### 3️⃣ Run Development Servers

```bash
npm --prefix backend run server   # http://localhost:4000
npm --prefix frontend run dev     # http://localhost:5173
npm --prefix admin run dev        # http://localhost:5174
```

### 4️⃣ Run Tests & Production Builds

```bash
npm --prefix backend test
npm --prefix frontend run build
npm --prefix admin run build
```

---

## 🔒 Security Highlights

- Role-scoped JWT authentication (`role` claim + `7d` expiry — no plaintext credentials inside tokens)
- Sliding-window rate limiting on login/registration (`authLimiter`) and general `/api` traffic
- Strict CORS origin allowlist, `X-Frame-Options: DENY`, `nosniff`, and hidden `X-Powered-By`
- `5 MB` max upload size + MIME allowlist on `multer` image uploads
- NoSQL slot-key validation (`isValidSlotKey`) and atomic conditional slot reservation
- Stripe server-side Checkout verification + raw-body webhook signature support

---

## 🚀 Future Enhancements

- Expanded frontend component & end-to-end UI tests (Vitest / Playwright)
- Automated email & SMS appointment notifications/reminders
- Live WebRTC video teleconsultation room integration
- Granular per-weekday doctor shift schedules & leave calendar

---

## 👨‍💻 Author

**Akshay Kumar Reddy**

- 🐙 GitHub: https://github.com/akhssm
- 💼 LinkedIn: https://www.linkedin.com/in/akshay-manda-b65757244/

---

## 🤝 Contributing

Contributions, issues, and feature requests are welcome. Fork the repository, create a feature branch, and open a Pull Request.

---

## 📄 License

This project is licensed under the **MIT License**.
