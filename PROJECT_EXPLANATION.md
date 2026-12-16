# DarshanEase — Project Explanation and Objective Mapping

## Project purpose
DarshanEase is a centralized temple darshan reservation and pilgrimage management application. It addresses fragmented temple information and manual reservation administration through role-based workflows for Devotees, temple Organizers and Admin.

## Roles
- **Devotee:** registers publicly, explores temples, views Normal/VIP/Special Darshan categories, selects a date and available time slot, books tickets, sees booking history and downloads a PDF confirmation with QR code.
- **Temple Organizer:** cannot self-register. Admin creates the Organizer login. An Organizer can create temple profiles, upload images, update their temple information, configure darshan categories/prices/time slots and monitor bookings for their own temples.
- **Administrator:** creates/deactivates Organizer accounts, assigns existing temples, manages platform users, views all bookings and changes the Admin password.

## Proposed solution
The platform provides a public temple directory, secure login and authorization, configurable darshan services, capacity-aware booking, demo payment simulation, booking history and centralized administration.

## Objective-to-implementation mapping

| Objective | Implementation | Skills |
|---|---|---|
| 1. Centralized temple directory | Temple model, listing/search/detail APIs and React discovery pages | Node.js, Express, REST APIs, JavaScript |
| 2. Secure registration/login and role interfaces | Devotee public registration, Admin-created Organizer accounts, bcrypt hashing, JWT and backend role checks | MongoDB, data modeling, authentication, authorization |
| 3. Multiple darshan categories and configurable prices | Darshan model linked to Temple; Organizer/Admin create/update/deactivate services | React, JavaScript, responsive UI, CRUD |
| 4. Booking, quantity and amount calculation | Server-side price lookup, quantity validation, date/slot selection, capacity checks, idempotent booking and simulated payment | Full-stack development, API integration, validation |
| 5. Organizer dashboard | Temple creation/update, image upload, darshan category and slot management, own-temple booking monitoring | MERN CRUD, file upload, authorization |
| 6. Admin dashboard | Organizer creation/deactivation, temple assignment, user listing, all-bookings view and Admin password update | MongoDB aggregation, Express middleware, administration |

## Booking calculation and payment
The server calculates:
`Total = (Darshan price × ticket quantity) + ₹20 convenience fee`

The application uses a demo payment simulation only. No real payment gateway is connected and no money is collected. A real gateway can be integrated after the payment provider and production requirements are confirmed.

## Ticket expiry
Confirmed booking history is retained. After the visit date and selected slot end time pass, a backend worker changes the booking status to `expired`; the expired ticket is no longer downloadable as an active ticket.

## Data model relationships
- User (Organizer) → many Temples
- Temple → many Darshan services
- Darshan → many dated Darshan slots
- Devotee (User) → many Bookings
- Booking → one Temple, one Darshan service and one slot

## Important scope limitations
This is an academic MVP. Demo payment is not a real financial transaction. QR codes encode booking references but do not independently prove identity or payment. Production deployment needs secure token storage, HTTPS, rate limiting, audit logs, backups, official temple data validation, QR check-in verification, object storage and real payment gateway integration with verified webhooks.
