# DarshanEase temple discovery and demo data

## Temple discovery
- The home page loads featured temple records from `GET /api/temples`.
- Explore Temples supports temple name/city search, category filtering, loading/error/empty states and responsive cards.
- Temple details display the temple profile and its active darshan categories.
- The Book Darshan action opens the booking flow. If no darshan category or slot has been configured yet, the booking page explains what is missing instead of presenting false availability.
- Temple images support uploaded `/uploads/...` paths and full HTTP(S) image URLs.

## Demo temple data
The optional `npm run seed:temples` command creates the sample temple records in MongoDB. The sample listings are explicitly marked as demo records and must not be treated as official temple information.

By default, seeded demo temples are assigned to the active Admin account. This avoids accidentally assigning public demo listings to a Devotee account. Admin can assign any existing temple to an active Organizer from the Admin dashboard.

To seed for a specific active Organizer instead, set `ORGANIZER_EMAIL` in the server environment before running the seed command.

## Organizer workflow
1. Log in as Admin.
2. Open **Create Organizer** in the Admin dashboard.
3. Enter the Organizer name, email and temporary password. Optionally assign an existing temple.
4. Give the Organizer their credentials securely.
5. The Organizer logs in through the normal `/login` page.
6. The Organizer can create a temple if none was assigned, add darshan categories and prices, create date/time slots, update temple details, and view bookings for their own temples.

Organizer self-registration is disabled. Only an authenticated Admin can create Organizer accounts.

## Run locally
1. Keep your private `server/.env` file locally. Do not commit or share it.
2. Install dependencies from the project root with `npm install`.
3. Start both applications with `npm run dev`.
4. Frontend: `http://localhost:5173`
5. Backend health check: `http://localhost:5000/api/health`
6. If demo temple records are needed, run `npm run seed:temples` after the Admin account exists.

## Payment and ticket expiry
- Payment is simulated only. No payment provider is connected and no real money is collected.
- The server calculates the total from the stored darshan price, ticket quantity and ₹20 convenience fee.
- Confirmed booking records are retained as history. After the visit date/time has passed, the booking is marked `expired` and the downloadable active ticket is no longer available.
