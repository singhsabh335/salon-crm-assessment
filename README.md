# Salon CRM

A focused multi-tenant Salon CRM slice: **backend API + React Native mobile app**.

This is not a complete CRM. It tests how a small product is designed and secured: role-based access, subscription gating, appointment conflict detection, geo-fencing, and tenant isolation.

The **web panel is not built in this phase**. The backend already exposes the APIs the PDF web screens will need later.

Source of truth: *Full-Stack Developer Technical Assessment — Salon CRM*.

---

## 1. Project overview

| Piece | Status |
| --- | --- |
| Backend API (Node.js / Express / MongoDB) | Implemented |
| React Native mobile (Expo) | Implemented |
| Web panel (React / MUI) | Out of scope this phase |
| DB setup + seed | Implemented |

**Mobile screens (PDF only):** Login, Dashboard, Check-In, Today's Appointments.

---

## 2. Architecture

```
salon-crm/
├── backend/          Express API, Mongoose models, Jest tests
├── mobile/           Expo React Native app
├── REQUIREMENTS.md   PDF-mapped checklist
├── ASSESSMENT-CHECKLIST.md
└── README.md
```

Backend layout:

```
backend/src/
  config/         env, DB, constants
  models/         User, Salon, Plan, SubscriptionHistory, Client, Staff, Service, Appointment, Attendance
  middleware/     authenticate, authorizeRoles, requireActiveSubscription
  services/       auth, subscription, appointment, attendance
  controllers/    HTTP handlers
  routes/         Express routers
  validators/     request validation
  utils/          JWT, Haversine, working-hours helpers
  seed/           development data
```

Request flow:

1. JWT is verified (`authenticate`). Identity, role, and `salonId` come from the authenticated user (reloaded from the database).
2. Role is checked (`authorizeRoles`).
3. For salon operations, subscription validity is computed from `subscriptionEndDate` in the database (`requireActiveSubscription`).
4. Salon-scoped queries always use `req.user.salonId`. Client-supplied `salonId` is ignored for salon users.

Mobile talks to the same API. UI hiding is not treated as security.

---

## 3. Backend setup

Requires Node.js 18+ and npm.

```bash
cd backend
cp .env.example .env
npm install
```

## 4. MongoDB setup

Local MongoDB 7 is expected:

```text
MONGODB_URI=mongodb://127.0.0.1:27017/salon-crm
```

Start mongod if it is not already running, then seed (below). Tests use an in-memory MongoDB and do not need the local daemon.

## 5. Environment variables

`backend/.env.example`:

| Variable | Purpose |
| --- | --- |
| `PORT` | API port (default `4000`) |
| `MONGODB_URI` | Mongo connection string |
| `JWT_SECRET` | Signing secret (**change this**) |
| `JWT_EXPIRES_IN` | Token lifetime (default `7d`) |
| `NODE_ENV` | `development` / `test` / `production` |
| `SALON_TIMEZONE` | Calendar date for “today” (default `Asia/Kolkata`) |
| `CORS_ORIGIN` | `*` or comma-separated origins |

`mobile/.env.example`:

| Variable | Purpose |
| --- | --- |
| `EXPO_PUBLIC_API_URL` | Backend base URL |

Do not commit real secrets. `.env` files are gitignored.

## 6. Seed instructions

```bash
cd backend
npm run seed
```

This **wipes** the `salon-crm` database and inserts two salons, three plans, users for all three roles, catalog data, appointments, and one attendance row.

## 7. Backend run commands

```bash
cd backend
npm run dev      # watch mode
npm start        # production-style
npm test         # Jest (55 tests)
npm run seed
```

Health check: `GET http://localhost:4000/health`

---

## 8. Mobile setup

Expo SDK 57, JavaScript, React Navigation, Axios, `expo-location`, `expo-secure-store`.

```bash
cd mobile
cp .env.example .env
# If you use a physical device, set EXPO_PUBLIC_API_URL to http://<your-lan-ip>:4000
npm install
```

## 9. Mobile run commands

```bash
cd mobile
npm start          # Expo Dev Tools / QR code
npm run ios        # iOS simulator
npm run android    # Android emulator
```

- iOS simulator: `http://localhost:4000` works.
- Android emulator: the app falls back to `http://10.0.2.2:4000` if no env/LAN host is found.
- Physical device: set `EXPO_PUBLIC_API_URL` to your computer’s LAN IP. The app also tries the Expo packager host.

Location permission is required for Check-In. Simulators need a simulated GPS position (Xcode: Features → Location; Android emulator extended controls).

---

## 10. Test credentials

Password for every seed user: **`Password123!`**

| Role | Email | Salon |
| --- | --- | --- |
| SUPER_ADMIN | `superadmin@saloncrm.test` | — |
| SALON_OWNER | `owner.glow@saloncrm.test` | Glow Hair Studio |
| RECEPTIONIST | `receptionist.glow@saloncrm.test` | Glow Hair Studio |
| SALON_OWNER | `owner.luxe@saloncrm.test` | Luxe Beauty Lounge |
| RECEPTIONIST | `receptionist.luxe@saloncrm.test` | Luxe Beauty Lounge |

Glow geo-fence (inside check-in): `28.6315, 77.2167` radius **200 m**  
Luxe geo-fence: `19.0596, 72.8295` radius **150 m**

---

## 11. API overview

| Method | Path | Who | Notes |
| --- | --- | --- | --- |
| POST | `/api/auth/login` | public | JWT + user |
| GET | `/api/auth/me` | authenticated | |
| POST | `/api/plans` | SUPER_ADMIN | create plan |
| GET | `/api/plans` | SUPER_ADMIN | list |
| PUT | `/api/plans/:id` | SUPER_ADMIN | update |
| GET | `/api/salons` | SUPER_ADMIN | list salons |
| POST | `/api/salons/:salonId/subscription/assign` | SUPER_ADMIN | writes history |
| POST | `/api/salons/:salonId/subscription/renew` | SUPER_ADMIN | writes history |
| POST | `/api/salons/:salonId/subscription/upgrade` | SUPER_ADMIN | writes history |
| GET | `/api/subscription/history` | SUPER_ADMIN | optional `?salonId=` |
| GET | `/api/subscription/status` | SALON_OWNER | |
| GET | `/api/dashboard` | OWNER, RECEPTIONIST | count, subscription, attendance |
| GET | `/api/appointments` | OWNER, RECEPTIONIST | optional `?date=YYYY-MM-DD` |
| GET | `/api/appointments/today` | OWNER, RECEPTIONIST | |
| POST | `/api/appointments` | OWNER, RECEPTIONIST | create |
| PATCH | `/api/appointments/:id` | SALON_OWNER | status only |
| GET | `/api/clients` | OWNER, RECEPTIONIST | |
| GET | `/api/staff` | OWNER, RECEPTIONIST | |
| GET | `/api/services` | OWNER, RECEPTIONIST | |
| POST | `/api/attendance/check-in` | OWNER, RECEPTIONIST | body `{ latitude, longitude }` |
| POST | `/attendance/check-in` | same | PDF path alias |
| GET | `/api/attendance` | OWNER, RECEPTIONIST | salon-scoped list |

Unauthorized operations return **403**. Missing/invalid/expired JWT returns **401**. Staff schedule conflicts return **409**.

---

## 12. RBAC explanation

PDF: *“The backend must enforce every permission. Hiding a button on the frontend is not sufficient.”*

| Role | Allowed | Forbidden |
| --- | --- | --- |
| **Super Admin** | login, create/update/view plans, view salons, assign/renew/upgrade, view subscription history | salon operational routes (appointments, clients, dashboard, check-in) |
| **Salon Owner** | login, dashboard, manage appointments (list/create/status), view clients/staff/services, view subscription status, check-in | plans, salon list, assign/renew/upgrade, subscription history |
| **Receptionist** | login, view/create appointments, view clients/staff/services, dashboard, check-in | subscriptions, plans, salon settings/admin, appointment status updates |

Middleware: `authenticate` + `authorizeRoles(...roles)`. Tests hit the API directly.

---

## 13. Tenant isolation explanation

Every salon-scoped query filters by **`req.user.salonId`** from the authenticated user.

Salon users cannot select a tenant via `req.body.salonId`, `req.query.salonId`, or `req.params.salonId`. Sending another salon’s id in the body (for example on check-in) does not change the salon used for geo-fencing.

Super Admin **is** allowed to target a salon with `:salonId` on assign/renew/upgrade and optional `?salonId=` on history — those routes are Super Admin only, which matches “operate across salons where the PDF permits it.”

---

## 14. Subscription logic

Plans: `name`, `price`, `durationInDays`, `maxStaff`, `maxAppointments`.

Salon stores `currentPlan`, `subscriptionStartDate`, `subscriptionEndDate`, `subscriptionStatus`.

Validity is computed on the server from **`subscriptionEndDate` vs now**. A client-supplied status is ignored.

Expired protected operations return:

```json
{
  "error": "SUBSCRIPTION_EXPIRED",
  "message": "Your subscription has expired. Please contact the administrator to renew your plan."
}
```

- **ASSIGN**: start now, end = now + `durationInDays`, status ACTIVE, history action `ASSIGN`.
- **RENEW**: if the current period is still in the future, start from that end; otherwise start now. Same (or provided) plan. History `RENEW`.
- **UPGRADE**: different plan, new period starts now. History `UPGRADE`.

Every assign/renew/upgrade writes `SubscriptionHistory`.

Dashboard and owner subscription status remain readable when expired so the app can show `EXPIRED`. Creating appointments, listing operational data, and check-in are blocked.

`maxAppointments` is enforced on create for non-cancelled appointments in the current period.

---

## 15. Appointment conflict logic

Working hours: **09:00–20:00**. The appointment must fall fully inside that window. Start at 09:00 is valid. End at 20:00 is valid.

Service durations (seeded per salon, matching the PDF):

- Haircut = 30 minutes
- Facial = 60 minutes
- Hair Color = 120 minutes

`endTime` is computed from `startTime` + service duration. A client-supplied `endTime` must match.

Staff overlap (active = not `CANCELLED`):

```text
newStart < existingEnd  AND  newEnd > existingStart
```

Example: existing 10:00–11:00 + new 10:30–11:30 → **409 STAFF_CONFLICT**.

Back-to-back (11:00–12:00 after 10:00–11:00) is allowed. Cancelled appointments do not block a slot. Different staff may overlap. Client/service/staff must belong to the authenticated salon.

Statuses: `PENDING | CONFIRMED | CANCELLED | COMPLETED`. Create defaults to `PENDING`.

---

## 16. Geo-fencing / Haversine

`POST /attendance/check-in` body: `{ latitude, longitude }` only.

The backend:

1. Authenticates the user
2. Takes `salonId` from the token
3. Loads salon `latitude`, `longitude`, `allowedRadius`
4. Computes distance with Haversine (`calculateDistanceInMeters`)
5. Accepts if `distance <= allowedRadius` and stores attendance (`userId`, `salonId`, coords, distance, timestamp)
6. Otherwise **403** `{ "error": "OUT_OF_RANGE" }`

Missing/invalid GPS → **400**. Missing salon geo config → **400**. An `inside: true` flag from the client is ignored.

Earth radius used: **6,371,000 m**.

---

## 17. Assumptions

1. **Staff vs User.** `Staff` are bookable employees. `User` is a login account (`SUPER_ADMIN` / `SALON_OWNER` / `RECEPTIONIST`). Attendance is recorded against the logged-in user.
2. **No Branch model.** PDF allows dropping Branch and storing lat/long/radius on Salon.
3. **Timezone.** “Today” uses `SALON_TIMEZONE` (default Asia/Kolkata). Appointment `date` is `YYYY-MM-DD`.
4. **Receptionist cannot PATCH appointment status.** PDF gives receptionist view/create; owner “manages” appointments.
5. **Check-in roles.** Owner and receptionist may check in. Super Admin has no salon.
6. **Dashboard when expired.** Readable so subscription status can be shown. Mutating/list operational routes still 403.
7. **Dashboard includes subscription status for receptionist** as a read-only field. Dedicated `/api/subscription/*` routes stay owner/admin only.
8. **Web UI** is deferred; APIs for those screens exist.
9. **Multiple check-ins per day** are stored; dashboard is “Checked In” if any record is today.
10. **Default appointment status** is `PENDING`.
11. **maxStaff** is stored on the plan. There is no staff-create API in this slice (staff is seeded).
12. Super Admin `salonId` in the URL is an admin targeting parameter, not a tenant spoofing vector.

---

## 18. Known limitations

- Web panel is not included in this phase.
- No pagination, search, or appointment reminders.
- Seed resets the database.
- No refresh-token rotation or rate limiting.
- GPS on simulators must be faked to test inside vs `OUT_OF_RANGE`.
- `maxStaff` is not enforced by a write API (no staff create endpoint).
- Error messages in development may include Mongoose validation text.

## 19. What would be improved with more time

- Build the PDF web panel on these APIs.
- Link staff records to user accounts for named check-in.
- Background job to persist `EXPIRED` instead of computing on read.
- Pagination, audit log of RBAC denials, refresh tokens.
- Map preview on Check-In for support/debug (still never send an inside flag).
- Stronger password policy and lockout after failed logins.

---

## Engineering decisions

- **JWT + bcrypt** as specified; password is `select: false`.
- **mongodb-memory-server** for tests so CI does not need a local daemon.
- **PDF check-in path** `/attendance/check-in` is mounted in addition to `/api/attendance/check-in`.
- **Subscription middleware** is reused rather than copying expiry checks into every controller.
- **Overlap is interval-based**, not “same hour” or string equality.
- **Mobile JWT** is stored in Expo SecureStore, not AsyncStorage.
- **No extra frameworks** (no Redis, queues, TypeScript, ORM besides Mongoose).
