# 🩺 Doctor Appointment Booking Platform

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Express_5-339933?logo=nodedotjs&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose_9-47A248?logo=mongodb&logoColor=white)
![Stripe](https://img.shields.io/badge/Payments-Stripe-635BFF?logo=stripe&logoColor=white)
![Cloudinary](https://img.shields.io/badge/Media-Cloudinary-3448C5?logo=cloudinary&logoColor=white)
![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)

A full-stack **MERN (MongoDB, Express.js, React, Node.js)** healthcare scheduling platform built around **three role-separated portals** (**Patient**, **Doctor**, and **Admin**) with real-time slot management, cross-portal profile/photo synchronization, revenue analytics, Cloudinary media uploads, and **Stripe Checkout** integration.

---

## 🚀 Live Demo

| Portal | Live URL | Access Role |
| :--- | :--- | :--- |
| 🌐 **Patient Portal** | https://doctor-appointment-frontend-qbpv.onrender.com/ | Patients |
| 👨‍⚕️ **Admin & Doctor Portal** | https://doctor-appointment-admin-imam.onrender.com | Doctors & Administrators |

---

## 🏗️ Engineering Highlights

- **🔐 Role-Separated Three-Portal Flow:** Patients sign in directly to an auth-gated booking interface, while staff workflows are isolated in a dedicated **Admin / Doctor** portal guarded by separate JWT middlewares (`authUser`, `authDoctor`, `authAdmin`).
- **🔄 Cross-Portal Snapshot Synchronization:** Patient and doctor profile/avatar edits (`userController` and `doctorController`) propagate cleanly into embedded appointment documents via `backend/utils/enrichAppointments.js`, eliminating stale profile photos or outdated bios across Patient, Doctor, and Admin tables.
- **📊 Operational Analytics & Status Filtering:** Admin and Doctor dashboards feature revenue breakdowns (collected vs. pending vs. cancelled), booking status filters (`Paid`, `Unpaid`, `Completed`, `Cancelled`), and search across appointments and clinicians.
- **🩺 12-Specialty Directory & Top Specialist Highlighting:** Home page showcases featured top-rated doctors across **12 medical specialities**, paired with a responsive 5-column directory supporting speciality filtering, availability filtering, and live search.

---

## 🛠️ Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **🎨 Frontend & Admin UI** | React 19, Vite 7, Tailwind CSS v4 (`@tailwindcss/vite`), React Router DOM v7, Axios, React Toastify |
| **⚙️ Backend API** | Node.js, Express 5, Mongoose 9, JWT (`jsonwebtoken`), `bcrypt`, `multer`, `validator` |
| **🗄️ Database & Storage** | MongoDB, Cloudinary |
| **💳 Payments** | Stripe Checkout |
| **☁️ Deployment** | Render |

---

## ✨ Key Features by Portal

### 👤 Patient Portal (`frontend/`)
- **🔒 Auth-Gated Onboarding:** Dedicated login and registration workflow with persistent JWT session handling.
- **🏠 Home & Specialist Showcase:** Featured top specialist per speciality across **12 specialities**, plus dedicated About and Contact pages.
- **🔍 Doctors Directory:** 5-column grid with live search, speciality filters, and availability filtering.
- **📅 Slot Booking & 💳 Stripe Checkout:** Real-time slot selection, consultation fee breakdown, related doctor suggestions, appointment history, booking cancellation, and Stripe payment verification.
- **🖼️ Profile & Click-to-Upload Avatar:** Editable personal details with direct Cloudinary image upload (`MyProfile.jsx`).

### 👨‍⚕️ Doctor Portal (`admin/` — Doctor Role)
- **📈 Doctor Dashboard:** Earnings metrics, appointment KPIs, trend overview, and upcoming patient queue with quick Complete/Cancel actions.
- **📋 Appointment Management:** Searchable, status-filterable patient queue displaying synced patient avatars and inline status controls.
- **🪪 Clinical Profile & Availability:** Two-column doctor summary card and clinical details sheet supporting click-to-upload avatar updates, fee changes, clinic address edits, clinical bio editing, and availability toggling.

### 👨‍💼 Admin Portal (`admin/` — Admin Role)
- **📊 Platform & Revenue Dashboard:** Collected vs. pending vs. cancelled revenue breakdown donut visualization, KPI summary cards, and aligned **Latest Bookings** overview.
- **🗂️ Global Appointment Controls:** Filter and search across all bookings with synced patient and doctor photos and administrative cancellation controls.
- **➕ Doctor Onboarding & Roster Management:** Sidebar **Add Doctor** workflow with Cloudinary photo upload alongside a filterable **Doctors List** with instant availability toggles.

---

## 🔌 API Endpoints Reference

| Prefix | Middleware | Endpoints |
| :--- | :--- | :--- |
| `/api/user` | Public / `authUser` | `POST /register`, `POST /login`, `GET /get-profile`, `POST /update-profile`, `POST /book-appointment`, `GET /appointments`, `POST /cancel-appointment`, `POST /payment-stripe`, `POST /verify-stripe` |
| `/api/doctor` | Public / `authDoctor` | `GET /list`, `POST /login`, `GET /appointments`, `POST /complete-appointment`, `POST /cancel-appointment`, `GET /dashboard`, `GET /profile`, `POST /update-profile` |
| `/api/admin` | Public / `authAdmin` | `POST /login`, `POST /add-doctor`, `POST /all-doctors`, `POST /change-availability`, `GET /appointments`, `POST /cancel-appointment`, `GET /dashboard` |

---

## 📂 Project Structure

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
├── backend/                        # Express 5 REST API & MongoDB schemas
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
FRONTEND_URL=http://localhost:5173
```

**🔑 `frontend/.env` and `admin/.env`**
```env
VITE_BACKEND_URL=http://localhost:4000
```

### 3️⃣ Run Development Servers

Start each service in a separate terminal:

```bash
npm --prefix backend run server   # http://localhost:4000
npm --prefix frontend run dev     # http://localhost:5173
npm --prefix admin run dev        # http://localhost:5174
```

### 4️⃣ Production Builds

```bash
npm --prefix frontend run build
npm --prefix admin run build
```

---

## 🔒 Security Highlights

- Role-isolated JWT authentication (`authUser`, `authDoctor`, `authAdmin`)
- Password hashing with `bcrypt` and request validation via `validator`
- Protected API endpoints and frontend/admin route guards
- Server-side Stripe Checkout session creation and verification
- Environment-based secret isolation (`.env` files excluded via `.gitignore`)

---

## 🚀 Future Enhancements

- Automated API & UI test coverage (Vitest / Supertest)
- Email & SMS appointment notifications
- Video teleconsultation support
- Patient reviews, ratings, and digital prescriptions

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
