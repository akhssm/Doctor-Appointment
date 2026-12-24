# MediCura — Doctor Appointment Booking Platform

A full-stack **MERN (MongoDB, Express.js, React, Node.js)** healthcare appointment platform featuring three role-separated portals (**Patient**, **Doctor**, and **Admin**), cross-portal profile/media synchronization, analytics dashboards, Cloudinary media storage, and **Stripe** online payments.

---

## Live Deployments

- **Patient Portal:** https://doctor-appointment-frontend-qbpv.onrender.com/
- **Admin & Doctor Portal:** https://doctor-appointment-admin-imam.onrender.com

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Patient & Staff Portals** | React 19, Vite 7, Tailwind CSS v4 (`@tailwindcss/vite`), React Router DOM v7, Axios, React Toastify |
| **Backend API** | Node.js, Express 5, Mongoose 9, JWT (`jsonwebtoken`), `bcrypt`, `multer`, `validator` |
| **Database & Media** | MongoDB, Cloudinary |
| **Payments** | Stripe Checkout |
| **Deployment** | Render |

---

## Key Features & Portals

### Patient Portal (`frontend/`)
- **Auth-Gated Experience:** Dedicated Patient Login & Registration flow separated from Staff/Admin portals, with MediCura branding and persistent JWT sessions.
- **Home & Specialist Discovery:** Hero showcase, **12 medical specialities**, and top-rated specialist highlights per speciality.
- **5-Column Doctors Directory:** Interactive filtering by speciality and availability plus live search across doctors, along with dedicated About and Contact pages.
- **Appointment Booking & Stripe Checkout:** Doctor profile details, fee breakdown, dynamic slot scheduling, related specialists, booking history, cancellation, and Stripe payment verification.
- **Profile Management:** Click-to-upload Cloudinary avatar updates (`MyProfile.jsx`) and editable personal/contact details.

### Admin Portal (`admin/` — Admin Role)
- **Operational Dashboard:** Revenue breakdown donut visualization (collected vs. pending vs. cancelled), platform KPIs (Doctors, Patients, Appointments, Revenue), and aligned **Latest Bookings** overview.
- **All Appointments Management:** Search and filter bookings by status (`Paid`, `Unpaid`, `Completed`, `Cancelled`), inspect synced patient/doctor avatars, and cancel bookings.
- **Doctor Onboarding & Directory:** Sidebar-driven **Add Doctor** workflow with Cloudinary image upload and specialty assignment, plus filterable **Doctors List** with instant availability toggles.

### Doctor Portal (`admin/` — Doctor Role)
- **Doctor Dashboard:** Earnings summary, appointment metrics, completion tracking, and upcoming patient queue with quick Complete/Cancel actions.
- **Appointments Queue:** Searchable, status-filterable appointment list with synced patient photos and inline status controls.
- **Doctor Profile & Availability:** Two-column clinical summary and details sheet supporting click-to-upload avatar updates, consultation fee updates, clinic address edits, clinical bio editing, and availability toggle.

### Cross-Portal Architecture Highlights
- **Snapshot Media Synchronization:** Profile and avatar updates made by patients (`userController`) or doctors (`doctorController`) propagate cleanly to embedded appointment snapshots via `backend/utils/enrichAppointments.js`, ensuring consistent photos and details across Patient, Doctor, and Admin views.
- **Role-Based Access Control:** Separate JWT authentication middlewares (`authUser`, `authDoctor`, `authAdmin`) protect each portal's API endpoints.

---

## API Endpoints Overview

| Prefix | Auth | Endpoints |
| :--- | :--- | :--- |
| `/api/user` | Public / `authUser` | `POST /register`, `POST /login`, `GET /get-profile`, `POST /update-profile`, `POST /book-appointment`, `GET /appointments`, `POST /cancel-appointment`, `POST /payment-stripe`, `POST /verify-stripe` |
| `/api/doctor` | Public / `authDoctor` | `GET /list`, `POST /login`, `GET /appointments`, `POST /complete-appointment`, `POST /cancel-appointment`, `GET /dashboard`, `GET /profile`, `POST /update-profile` |
| `/api/admin` | Public / `authAdmin` | `POST /login`, `POST /add-doctor`, `POST /all-doctors`, `POST /change-availability`, `GET /appointments`, `POST /cancel-appointment`, `GET /dashboard` |

---

## Project Structure

```text
Doctor-Appointment/
├── admin/                          # Staff Portal (Admin & Doctor views)
│   ├── public/favicon.svg
│   └── src/
│       ├── components/             # Navbar, Sidebar
│       ├── context/                # AdminContext, DoctorContext, AppContext
│       └── pages/
│           ├── Admin/              # Dashboard, AllAppointments, AddDoctor, DoctorsList
│           ├── Doctor/             # DoctorDashboard, DoctorAppointments, DoctorProfile
│           └── Login.jsx           # Role-switched Admin / Doctor login
├── backend/                        # Express 5 REST API & MongoDB models
│   ├── config/                     # mongodb.js, cloudinary.js
│   ├── controllers/                # adminController, doctorController, userController
│   ├── middlewares/                # authAdmin, authDoctor, authUser, multer
│   ├── models/                     # appointmentModel, doctorModel, userModel
│   ├── routes/                     # adminRoute, doctorRoute, userRoute
│   ├── utils/                      # enrichAppointments.js
│   └── server.js
└── frontend/                       # Patient Portal
    ├── public/favicon.svg
    └── src/
        ├── components/             # Navbar, Header, Footer, SpecialityMenu, TopDoctors, RelatedDoctors, Banner
        ├── context/                # AppContext
        └── pages/                  # Home, Doctors, Appointment, About, Contact, Login, MyProfile, MyAppointments
```

---

## Local Setup

### 1. Clone & Install Dependencies

```bash
git clone https://github.com/akhssm/Doctor-Appointment.git
cd Doctor-Appointment

npm --prefix backend install
npm --prefix frontend install
npm --prefix admin install
```

### 2. Configure Environment Variables

**`backend/.env`**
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
FRONTEND_URL=http://localhost:5173
```

**`frontend/.env` and `admin/.env`**
```env
VITE_BACKEND_URL=http://localhost:4000
```

### 3. Run Development Servers

Run each service in a separate terminal:

```bash
npm --prefix backend run server   # http://localhost:4000
npm --prefix frontend run dev     # http://localhost:5173
npm --prefix admin run dev        # http://localhost:5174
```

### 4. Production Builds

```bash
npm --prefix frontend run build
npm --prefix admin run build
```

---

## Security Features

- Role-isolated JWT authentication (`authUser`, `authDoctor`, `authAdmin`)
- Password hashing with `bcrypt` and input validation via `validator`
- Protected API routes and client-side auth gating
- Stripe server-side checkout session creation and verification
- Environment-based secret management (`.env` excluded via `.gitignore`)

---

## Future Enhancements

- Automated unit & integration test suite (Vitest / Supertest)
- Email & SMS appointment reminders
- Video teleconsultation integration
- Patient reviews & ratings and prescription records

---

## Author

**Akshay Kumar Reddy**
- GitHub: https://github.com/akhssm
- LinkedIn: https://www.linkedin.com/in/akshay-manda-b65757244/

---

## License

This project is licensed under the MIT License.
