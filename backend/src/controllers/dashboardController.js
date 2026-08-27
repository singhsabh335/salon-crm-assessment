const { asyncHandler } = require('../utils/ApiError');
const appointmentService = require('../services/appointmentService');
const attendanceService = require('../services/attendanceService');
const subscriptionService = require('../services/subscriptionService');
const { getTodayDateString } = require('../utils/time');

const getDashboard = asyncHandler(async (req, res) => {
  const date = getTodayDateString();
  const appointments = await appointmentService.listAppointments(req.user.salonId, { date });
  const subscription = await subscriptionService.getSubscriptionState(req.user.salonId);
  const checkedIn = await attendanceService.hasCheckedInToday(req.user.userId, req.user.salonId);

  res.json({
    todayAppointmentCount: appointments.length,
    subscriptionStatus: subscription.status,
    currentPlan: subscription.currentPlan
      ? {
          id: subscription.currentPlan._id,
          name: subscription.currentPlan.name,
        }
      : null,
    subscriptionEndDate: subscription.subscriptionEndDate,
    attendanceStatus: checkedIn ? 'CHECKED_IN' : 'NOT_YET_CHECKED_IN',
  });
});

module.exports = { getDashboard };
