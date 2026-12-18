# DarshanEase — MERN Temple Darshan Booking System

DarshanEase is a MERN-stack web application that simplifies temple visits by allowing devotees to explore temples, check darshan timings and availability, and book tickets online. It provides secure user authentication, booking management, organizer and admin dashboards, and a demo payment system, making pilgrimage planning easier, faster, and more convenient.

A MERN temple discovery, darshan booking and management application with Devotee, Organizer and Admin roles.
DarshanEase frontend deployment update.

## Stack
- Frontend: React 18, Vite, React Router, Axios, Bootstrap
- Backend: Node.js, Express
- Database: MongoDB + Mongoose
- Supporting libraries: JWT, bcryptjs, multer, PDFKit, qrcode, express-validator, helmet

## Requirements
- Node.js 18.18+ (Node 20 LTS recommended)
- MongoDB Community Server or MongoDB Atlas

## Run locally
1. Copy `server/.env.example` to `server/.env` and configure `MONGO_URI` and `JWT_SECRET`. Keep the real `.env` private.
2. Install dependencies from the project root:
   ```bash
   npm install
   ```
3. Start backend and frontend:
   ```bash
   npm run dev
   ```
4. Frontend: `http://localhost:5173`
5. Backend health check: `http://localhost:5000/api/health`

## Seed an administrator
```bash
npm run seed:admin
```
The seed script creates the default Admin account only when it does not already exist. Change its password immediately after first login using **Admin dashboard → Admin account security**. Existing Admin passwords are not overwritten by the seed script.

## Roles and account access
- **Devotee:** public registration is available at `/register`. Devotees explore temples, book darshan, view their bookings and download PDF tickets.
- **Organizer:** public self-registration is disabled. Only Admin can create an Organizer account from the Admin dashboard. Admin may assign an existing temple. An Organizer can also create a temple and manage only their own assigned temple records and bookings.
- **Admin:** manages Organizer accounts, assigns temples, views users and all bookings, and changes the Admin password. Admin accounts are created by a trusted operator/seed script.

Login is shared at `/login`. Login and registration pages intentionally hide the site Navbar and Footer. Password fields include a show/hide control.

## Main API routes
- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- `GET/POST/PUT/DELETE /api/temples` and `GET /api/temples/:id`
- `GET/POST/PUT/DELETE /api/darshan`
- `GET/POST/PUT/DELETE /api/darshan-slots`
- `POST /api/bookings`, `GET /api/bookings/my`, `GET /api/bookings/organizer`, `GET /api/bookings/:id/ticket`
- `GET /api/admin/dashboard`, `GET /api/admin/users`, `GET /api/admin/bookings`
- `POST /api/admin/organizers`, `DELETE /api/admin/organizers/:id`
- `GET /api/admin/temples`, `PATCH /api/admin/temples/:id/organizer`, `PATCH /api/admin/password`

## Booking and payment notes
- The server reads the authoritative darshan price from MongoDB and calculates `(price × quantity) + ₹20 convenience fee`.
- The payment action is a **demo simulation only**. It does not connect to Razorpay, Stripe or another provider and it does not collect real money. A real gateway can be integrated later.
- Booking requests are protected and use server-side capacity checks and idempotency keys.
- After the visit date and slot end time pass, confirmed bookings are automatically marked `expired` by the backend worker. History remains visible, but the active ticket download is disabled.
- QR codes encode a booking reference. A QR code is an identifier, not proof of payment or identity.

## Important production limitations
This is an academic/MVP application. Before production use, configure HTTPS, secure token storage, rate limiting, audit logs, backups, production image storage, official temple data verification, QR check-in verification and a real payment gateway with verified webhooks.
##Phase wise Documentation:
View project documentation on google drive:https://drive.google.com/drive/folders/1D7OAQDCUgH4totxNPfT6Cv0DxdcNlbRw?usp=drive_link
Video Demonstartion:https://drive.google.com/file/d/1oSTks-V2OJA0Wz6AK71cRsQ51Q4_GVsY/view?usp=drivesdk
