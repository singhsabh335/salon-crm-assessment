# Salon CRM — Requirements Checklist

Source of truth: **Full-Stack Developer Technical Assessment — Salon CRM** PDF.

This checklist is mapped directly to the PDF (plus the implementation-phase scope: backend + React Native only; web panel is out of scope for this phase).

Status is tracked in `ASSESSMENT-CHECKLIST.md` after implementation.

---

## Scope (this phase)

- [ ] Backend API (Node.js / Express.js / MongoDB)
- [ ] React Native mobile app
- [ ] Do **not** build the Web Panel in this phase
- [ ] Web panel will use the same backend APIs later

## What is being evaluated (PDF)

- [ ] Backend API design (Node.js / Express / MongoDB)
- [ ] RBAC enforced server-side (not just hidden UI)
- [ ] Subscription/plan gating logic
- [ ] Appointment booking & conflict-detection logic
- [ ] Geo-fencing distance calculation (server-side)
- [ ] Tenant data isolation
- [ ] Edge-case handling
- [ ] Code quality, structure, and clarity of README/documentation

## Stack (PDF + this phase)

- [ ] Backend: Node.js, Express.js, MongoDB, Mongoose
- [ ] JWT authentication
- [ ] bcrypt / password hashing
- [ ] Mobile: React Native (Expo if RN is not already configured), JavaScript
- [ ] React Navigation
- [ ] API integration with Axios or fetch
- [ ] Device location APIs
- [ ] Do **not** introduce unnecessary technologies
- [ ] Do **not** build Frontend (web): React.js / Material UI in this phase

---

## 1. Roles (RBAC)

Roles use PDF names; API stores them as:

- `SUPER_ADMIN` (Super Admin)
- `SALON_OWNER` (Salon Owner)
- `RECEPTIONIST` (Receptionist)

### Super Admin

- [ ] Login
- [ ] Create/update plans
- [ ] View salons
- [ ] Assign/renew plans
- [ ] View subscription history

### Salon Owner

- [ ] Login
- [ ] View dashboard
- [ ] Manage appointments
- [ ] View clients
- [ ] View subscription status

### Receptionist

- [ ] Login
- [ ] View/create appointments
- [ ] View clients
- [ ] MUST NOT touch subscriptions
- [ ] MUST NOT touch salon settings
- [ ] MUST NOT touch plans

### Enforcement

- [ ] The backend must enforce every permission
- [ ] Hiding a button on the frontend is not sufficient
- [ ] Will be tested directly against the API
- [ ] HTTP 403 for unauthorized operations
- [ ] Reusable `authenticate` middleware
- [ ] Reusable `authorizeRoles(...roles)` middleware
- [ ] Tests for every important permission boundary
- [ ] Salon Owner MUST NOT manage plans
- [ ] Salon Owner MUST NOT perform Super Admin operations

---

## Authentication (implementation spec, mapped to PDF Login)

- [ ] `POST /api/auth/login`
- [ ] Validate email/password
- [ ] Compare password securely (bcrypt)
- [ ] Generate JWT
- [ ] JWT includes user identity
- [ ] JWT includes role
- [ ] JWT includes salonId when applicable
- [ ] JWT contains enough information for authorization and tenant isolation
- [ ] Missing token handled
- [ ] Invalid token handled
- [ ] Expired token handled
- [ ] Invalid credentials handled

User fields:

- [ ] name
- [ ] email
- [ ] password
- [ ] role
- [ ] salonId where applicable

---

## 2. Subscription / Plan Module (simplified)

### Plan

- [ ] Super Admin can create a plan
- [ ] Super Admin can update a plan
- [ ] Super Admin can view plans
- [ ] Plan fields: `name`, `price`, `durationInDays`, `maxStaff`, `maxAppointments`

### Salon subscription storage

- [ ] `currentPlan`
- [ ] `subscriptionStartDate`
- [ ] `subscriptionEndDate`
- [ ] `subscriptionStatus`

### Subscription expiry (server-side)

- [ ] Enforced server-side (do not trust frontend/mobile status)
- [ ] Determine validity using backend/database data
- [ ] Reusable subscription middleware/service
- [ ] If expired, protected subscription-dependent operations return HTTP 403:

```json
{
  "error": "SUBSCRIPTION_EXPIRED",
  "message": "Your subscription has expired. Please contact the administrator to renew your plan."
}
```

- [ ] Tests: active subscription
- [ ] Tests: expired subscription
- [ ] Tests: exact required error response

### Assign / renew / upgrade

- [ ] Assign
- [ ] Renew
- [ ] Upgrade (PDF history action includes UPGRADE)
- [ ] Every assign/renew/upgrade MUST create a SubscriptionHistory record

### SubscriptionHistory

- [ ] `salonId`
- [ ] `planId`
- [ ] `startDate`
- [ ] `endDate`
- [ ] `price`
- [ ] `action` (`ASSIGN` | `RENEW` | `UPGRADE`)
- [ ] `createdAt`

---

## 3. Appointment Module — the core logic test

### Fields

- [ ] `client`
- [ ] `service`
- [ ] `staff`
- [ ] `date`
- [ ] `startTime`
- [ ] `endTime`
- [ ] `status`
- [ ] `salonId`

### Status

- [ ] `PENDING`
- [ ] `CONFIRMED`
- [ ] `CANCELLED`
- [ ] `COMPLETED`

### Salon config (hardcode or seed)

- [ ] Opening 09:00
- [ ] Closing 20:00
- [ ] Haircut (30m)
- [ ] Facial (60m)
- [ ] Hair Color (120m)

### Server-side validation on create

- [ ] **Working hours** — appointment must fall fully inside 09:00–20:00
- [ ] **Staff conflict** — same staff member cannot have two overlapping active (non-cancelled) appointments
- [ ] Example: existing 10:00–11:00 + new 10:30–11:30 → reject
- [ ] Interval-overlap logic: `newStart < existingEnd` AND `newEnd > existingStart`
- [ ] **Cancelled appointments don't block a slot**
- [ ] Tenant validation: client, service, staff, appointment belong to authenticated user's salon
- [ ] Do not trust salonId supplied by client; use authenticated salonId
- [ ] Prefer HTTP 409 for staff scheduling conflicts
- [ ] Do not implement simplistic conflict checking

### Appointment edge cases (tests)

- [ ] Valid appointment
- [ ] Start before 09:00
- [ ] End after 20:00
- [ ] Exactly 09:00
- [ ] Exactly 20:00
- [ ] Appointment ending at 20:00
- [ ] Overlapping appointments
- [ ] Back-to-back appointments
- [ ] Cancelled appointment
- [ ] Same staff
- [ ] Different staff
- [ ] Wrong salon staff
- [ ] Wrong salon client
- [ ] Wrong salon service
- [ ] Invalid service
- [ ] Invalid date/time

---

## 4. Geo-Fencing Staff Check-In (simplified)

- [ ] Salon stores `latitude`, `longitude`, `allowedRadius` (meters)
- [ ] PDF allows salon geo configuration to be hardcoded or seeded (prefer stored on Salon)
- [ ] `POST /attendance/check-in`
- [ ] Request body: `{ "latitude": number, "longitude": number }`
- [ ] Authenticate user
- [ ] Determine salonId from authenticated user (never from client-supplied salon ID)
- [ ] Load salon
- [ ] Read salon latitude, longitude, allowedRadius
- [ ] Calculate distance using Haversine formula
- [ ] Compare distance against allowedRadius
- [ ] Distance math must run server-side — never trust a frontend "inside/outside" flag
- [ ] ≤ radius: check-in accepted, record saved with timestamp
- [ ] > radius: HTTP 403 `{ "error": "OUT_OF_RANGE" }`
- [ ] GPS unavailable / coordinates missing → HTTP 400 with a clear error, not a crash
- [ ] Reusable `calculateDistanceInMeters(latitude1, longitude1, latitude2, longitude2)`
- [ ] Unit tests for Haversine / geo

### Geo tests

- [ ] Inside radius
- [ ] Exactly on radius
- [ ] Outside radius
- [ ] Missing latitude
- [ ] Missing longitude
- [ ] Invalid latitude
- [ ] Invalid longitude
- [ ] Missing salon coordinates

### Attendance record

- [ ] staff/user
- [ ] salonId
- [ ] latitude
- [ ] longitude
- [ ] distance
- [ ] timestamp
- [ ] Do not allow a user to submit another salon's ID to bypass geo-fencing

---

## 5. Mobile App (React Native — minimal)

Only these screens:

- [ ] Login (email + password)
- [ ] Dashboard — today's appointment count, subscription status, attendance status (checked-in / not yet)
- [ ] Check-In — one button, grabs device location, calls `/attendance/check-in`, shows success/error
- [ ] Today's Appointments — simple list, read-only

### Mobile Login

- [ ] `LoginScreen`
- [ ] Fields: email, password
- [ ] On success: store JWT securely
- [ ] Store necessary user/session information
- [ ] Navigate to Dashboard
- [ ] Invalid credentials
- [ ] Network errors
- [ ] Loading state

### Mobile Dashboard

- [ ] `DashboardScreen`
- [ ] Today's appointment count
- [ ] Subscription status
- [ ] Attendance status: Checked In / Not Yet Checked In
- [ ] Fetch from backend APIs
- [ ] Do not calculate subscription validity locally

### Mobile Check-In

- [ ] `CheckInScreen`
- [ ] One check-in button
- [ ] Request location permission
- [ ] Get current GPS coordinates
- [ ] Send `{ latitude, longitude }` only (do not send inside/outside)
- [ ] Backend performs Haversine calculation
- [ ] Display success/error
- [ ] Handle: permission denied
- [ ] Handle: GPS unavailable
- [ ] Handle: location timeout
- [ ] Handle: network failure
- [ ] Handle: OUT_OF_RANGE
- [ ] Handle: successful check-in

### Mobile Today's Appointments

- [ ] Read-only list
- [ ] Show: client, service, staff, date, start time, end time, status
- [ ] Do NOT implement appointment creation on mobile
- [ ] Do NOT implement client management on mobile
- [ ] Do NOT implement plan management on mobile
- [ ] Do NOT implement subscription management on mobile

### Mobile role awareness

- [ ] UI may use authenticated role for display
- [ ] Role-based UI is NOT security
- [ ] Backend remains the security boundary

### Mobile API layer

- [ ] Reusable API service (e.g. `mobile/src/api/`)
- [ ] Base URL from environment/configuration
- [ ] JWT headers
- [ ] Common errors, 401, 403, network errors
- [ ] Do not hardcode secrets

---

## 6. Web Panel (minimum screens) — NOT IN THIS PHASE

Documented for later; APIs should still support them:

- [ ] Login (API ready)
- [ ] Owner/Receptionist: Dashboard (today's appointments count) (API ready)
- [ ] Appointments (list + create) (API ready)
- [ ] Clients (list) (API ready)
- [ ] Owner only: Subscription status view (API ready)
- [ ] Super Admin: Plans (create/list) (API ready)
- [ ] Super Admin: Salons (list) (API ready)
- [ ] Super Admin: Subscription history (list) (API ready)
- [ ] Web UI itself is **out of scope** this phase

---

## 8. Database Models (minimum)

- [ ] User
- [ ] Salon
- [ ] Plan
- [ ] SubscriptionHistory
- [ ] Client
- [ ] Staff
- [ ] Service
- [ ] Appointment
- [ ] Attendance
- [ ] May simplify/merge models (e.g. drop Branch; store lat/long/radius on Salon) — justify in README
- [ ] Mongoose validation, timestamps where useful, indexes where useful, references where appropriate

### Salon fields (PDF + geo)

- [ ] name
- [ ] currentPlan
- [ ] subscriptionStartDate
- [ ] subscriptionEndDate
- [ ] subscriptionStatus
- [ ] latitude
- [ ] longitude
- [ ] allowedRadius

---

## Tenant isolation (mandatory)

- [ ] Every salon-scoped query must filter by salonId derived from the authenticated user's token
- [ ] NEVER trust `req.body.salonId` / `req.query.salonId` / `req.params.salonId` for normal salon users
- [ ] Use `req.user.salonId` as the tenant boundary
- [ ] A user from Salon A must never access Salon B data by changing an ID in the request
- [ ] Apply to: appointments, clients, staff, services, attendance, subscriptions where applicable, dashboards, any other salon-scoped data
- [ ] Super Admin may operate across salons where the PDF permits it
- [ ] Tests proving tenant isolation

---

## Dashboard API / Today's Appointments API

- [ ] Today's appointment count
- [ ] Subscription status
- [ ] Attendance status
- [ ] Use authenticated user/salon context
- [ ] Do not trust salonId from the mobile application
- [ ] Today's appointments API returns only the authenticated user's salon
- [ ] Mobile uses this API for a read-only list

---

## Seed data

- [ ] `npm run seed`
- [ ] SUPER_ADMIN
- [ ] SALON_OWNER
- [ ] RECEPTIONIST
- [ ] At least two salons (tenant isolation)
- [ ] Plans
- [ ] Subscription data
- [ ] Staff
- [ ] Clients
- [ ] Services
- [ ] Appointments
- [ ] Attendance where useful
- [ ] Credentials documented in README

---

## 9. Bonus (optional)

- [ ] Only if time remains; do not sacrifice core requirements
- [ ] If added: document problem, user flow, data model changes

---

## 10. Submission / README

Submit (this phase): Backend + Mobile app + DB setup + README (Web frontend later)

README must include:

- [ ] Project overview
- [ ] Architecture explanation (brief)
- [ ] Backend setup
- [ ] MongoDB setup
- [ ] Environment variables
- [ ] Seed instructions
- [ ] Backend run commands
- [ ] Mobile setup
- [ ] Mobile run commands
- [ ] Setup & run instructions (backend, web note, mobile, DB)
- [ ] Test credentials for all 3 roles
- [ ] API overview
- [ ] RBAC explanation
- [ ] Tenant isolation explanation
- [ ] Subscription logic
- [ ] Appointment conflict logic
- [ ] Geo-fencing / Haversine explanation
- [ ] Assumptions made
- [ ] Known limitations / what you'd improve with more time

---

## Backend testing (this phase)

### AUTH

- [ ] Valid login
- [ ] Invalid password
- [ ] Unknown user
- [ ] Missing JWT
- [ ] Invalid JWT

### RBAC

- [ ] Super Admin permissions
- [ ] Owner permissions
- [ ] Receptionist permissions
- [ ] Forbidden subscription access
- [ ] Forbidden plan access

### TENANT ISOLATION

- [ ] Salon A cannot access Salon B appointments
- [ ] Salon A cannot access Salon B clients
- [ ] Salon A cannot access Salon B staff
- [ ] Salon A cannot access Salon B attendance

### SUBSCRIPTION

- [ ] Active
- [ ] Expired
- [ ] Assign
- [ ] Renew
- [ ] Upgrade
- [ ] History

### APPOINTMENTS

- [ ] Working hours
- [ ] Duration
- [ ] Conflict
- [ ] Cancellation
- [ ] Back-to-back
- [ ] Tenant validation

### GEO

- [ ] Haversine
- [ ] Inside
- [ ] Boundary
- [ ] Outside
- [ ] Invalid GPS

---

## Security audit (this phase)

- [ ] Search for `req.body.salonId` / `req.query.salonId` / `req.params.salonId`
- [ ] Password hashing
- [ ] JWT validation
- [ ] Role enforcement
- [ ] Input validation
- [ ] MongoDB injection risks
- [ ] CORS
- [ ] Secrets
- [ ] Error leakage

---

## Evaluation Priority (PDF)

1. Backend RBAC + subscription gating actually enforced (not frontend-only)
2. Appointment conflict logic correctness
3. Tenant isolation
4. Code structure & clarity
5. README quality / documented assumptions
