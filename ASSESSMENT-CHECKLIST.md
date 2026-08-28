# Assessment checklist

Line-by-line mapping of the PDF (and this-phase implementation spec) to code and tests.

**Legend:** Done = implemented and exercised.

| Requirement | Status | Implementation / File | Test |
| --- | --- | --- | --- |
| Backend API Node/Express/MongoDB | Done | `backend/src/app.js`, `server.js`, `config/db.js` | `npm test`; `GET /health` |
| JWT authentication | Done | `utils/jwt.js`, `middleware/authenticate.js`, `POST /api/auth/login` | `tests/auth.test.js` |
| bcrypt password hashing | Done | `models/User.js` pre-save hook | valid/invalid login tests |
| `POST /api/auth/login` | Done | `controllers/authController.js` | AUTH suite |
| JWT includes identity, role, salonId | Done | `services/authService.js` | `tests/auth.test.js` |
| Missing / invalid / expired token | Done | `middleware/authenticate.js` | AUTH suite |
| Invalid credentials | Done | `authService.login` → 401 `INVALID_CREDENTIALS` | AUTH suite |
| SUPER_ADMIN role | Done | `config/constants.js` `ROLES.SUPER_ADMIN` | `tests/rbac.test.js` |
| SALON_OWNER role | Done | `ROLES.SALON_OWNER` | RBAC suite |
| RECEPTIONIST role | Done | `ROLES.RECEPTIONIST` | RBAC suite |
| Server-side RBAC | Done | `middleware/authorizeRoles.js` | RBAC suite (API, not UI) |
| Super Admin: plans create/update/view | Done | `routes/planRoutes.js` | RBAC + subscription tests |
| Super Admin: view salons | Done | `GET /api/salons` | RBAC |
| Super Admin: assign/renew plans | Done | `POST /api/salons/:salonId/subscription/{assign,renew}` | subscription tests |
| Super Admin: view subscription history | Done | `GET /api/subscription/history` | RBAC + subscription |
| Upgrade + history action `UPGRADE` | Done | `subscriptionService.upgradePlan` | subscription tests |
| Owner: dashboard | Done | `GET /api/dashboard` | RBAC, attendance dashboard test |
| Owner: manage appointments | Done | list/create + `PATCH` status | appointments + RBAC |
| Owner: view clients | Done | `GET /api/clients` | RBAC, tenant isolation |
| Owner: view subscription status | Done | `GET /api/subscription/status` | RBAC, subscription |
| Receptionist: view/create appointments | Done | appointment routes | RBAC |
| Receptionist: view clients | Done | client routes | RBAC |
| Receptionist cannot touch subscriptions | Done | 403 on `/api/subscription/*` | RBAC |
| Receptionist cannot touch plans | Done | 403 on `/api/plans` | RBAC |
| Receptionist cannot modify salon settings | Done | salon routes Super Admin only; no owner salon PATCH | RBAC |
| Owner cannot manage plans / Super Admin ops | Done | 403 on plans, salons, history | RBAC |
| HTTP 403 unauthorized | Done | `authorizeRoles` | RBAC |
| Plan fields name/price/durationInDays/maxStaff/maxAppointments | Done | `models/Plan.js` | plan create test |
| Salon currentPlan, dates, subscriptionStatus | Done | `models/Salon.js` | subscription tests |
| Salon latitude, longitude, allowedRadius | Done | `models/Salon.js` + seed | geo/attendance tests |
| Subscription expiry server-side | Done | `middleware/requireActiveSubscription.js`, `subscriptionService.getSubscriptionState` | subscription tests |
| Exact `SUBSCRIPTION_EXPIRED` payload | Done | `config/constants.js` | `tests/subscription.test.js` |
| Do not trust frontend subscription status | Done | status computed from `subscriptionEndDate` | subscription tests |
| SubscriptionHistory fields + ASSIGN/RENEW/UPGRADE | Done | `models/SubscriptionHistory.js` | subscription tests |
| Appointment fields + statuses | Done | `models/Appointment.js` | appointments tests |
| Working hours 09:00–20:00 | Done | `utils/time.js`, `appointmentService` | start before 09:00, end after 20:00, exactly 09:00, ending 20:00 |
| Haircut 30 / Facial 60 / Hair Color 120 | Done | seed + `SERVICE_DURATIONS_MINUTES` | duration tests |
| Staff overlap `newStart < existingEnd AND newEnd > existingStart` | Done | `utils/time.timesOverlap` | 10:00–11:00 vs 10:30–11:30 → 409 |
| Cancelled appointments do not block | Done | filter `$ne: CANCELLED` | cancelled test |
| Back-to-back allowed | Done | equal endpoints are not overlap | back-to-back test |
| Tenant validation on client/service/staff | Done | `assertBelongsToSalon` | wrong salon staff/client/service |
| HTTP 409 staff conflict | Done | `STAFF_CONFLICT` | overlap test |
| `POST /attendance/check-in` | Done | `routes/attendanceRoutes.js` mounted at `/attendance` and `/api/attendance` | attendance tests |
| Body `{ latitude, longitude }` only | Done | `validators/attendanceValidators.js` | inside flag ignored test |
| salonId from authenticated user | Done | `attendanceController` uses `req.user.salonId` | body salonId hijack test |
| Haversine server-side | Done | `utils/geo.js` `calculateDistanceInMeters` | `tests/geo.test.js` |
| ≤ radius accept; > radius `OUT_OF_RANGE` | Done | `attendanceService.checkIn` | inside, boundary, outside |
| Missing GPS → 400 | Done | `parseCoordinates` | missing lat/lon tests |
| Attendance record fields | Done | `models/Attendance.js` | inside radius persisted test |
| Dashboard: today count, subscription, attendance | Done | `controllers/dashboardController.js` | dashboard tests |
| Do not calculate subscription locally | Done | mobile displays API `subscriptionStatus` | mobile `DashboardScreen.js` |
| Today's appointments salon-scoped | Done | `GET /api/appointments/today` | appointments today test |
| Models: User, Salon, Plan, SubscriptionHistory, Client, Staff, Service, Appointment, Attendance | Done | `backend/src/models/*` | used throughout tests |
| Tenant isolation mandatory | Done | all salon queries use `req.user.salonId` | `tests/tenantIsolation.test.js` |
| Seed SUPER_ADMIN, OWNER, RECEPTIONIST, two salons | Done | `backend/src/seed/seed.js` | `npm run seed` |
| `npm run seed` | Done | `package.json` script | executed |
| Mobile Login | Done | `mobile/src/screens/LoginScreen.js` | stores JWT via SecureStore |
| Mobile Dashboard | Done | `DashboardScreen.js` | fetches `/api/dashboard` |
| Mobile Check-In | Done | `CheckInScreen.js` → `POST /attendance/check-in` | permission, GPS, OUT_OF_RANGE, success |
| Mobile Today's Appointments | Done | `TodayAppointmentsScreen.js` | read-only list |
| No mobile appointment/client/plan/subscription management | Done | only four screens | — |
| Mobile API layer | Done | `mobile/src/api/` | JWT, 401, 403, network |
| API URL from config/env | Done | `mobile/src/config.js`, `EXPO_PUBLIC_API_URL` | — |
| Web Login | Done | `web/src/pages/LoginPage.jsx` | manual |
| Web Dashboard (today count) | Done | `web/src/pages/DashboardPage.jsx` | manual |
| Web Appointments list + create | Done | `web/src/pages/AppointmentsPage.jsx` | manual |
| Web Clients list | Done | `web/src/pages/ClientsPage.jsx` | manual |
| Web Owner Subscription status | Done | `web/src/pages/SubscriptionPage.jsx` | manual |
| Web Super Admin Plans create/list | Done | `web/src/pages/PlansPage.jsx` | manual |
| Web Super Admin Salons list | Done | `web/src/pages/SalonsPage.jsx` | manual |
| Web Super Admin Subscription history | Done | `web/src/pages/SubscriptionHistoryPage.jsx` | manual |
| Web role-based navigation | Done | `web/src/components/AppLayout.jsx`, `App.jsx` | UI hides; API enforces |
| README setup, credentials, architecture, assumptions, limitations | Done | `salon-crm/README.md` | — |
| Bonus features | Skipped | Core requirements prioritized | — |
