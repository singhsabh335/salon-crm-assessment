import {
  Alert,
  Box,
  Card,
  CardContent,
  CircularProgress,
  Grid,
  Typography,
} from '@mui/material';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import CardMembershipIcon from '@mui/icons-material/CardMembership';
import HowToRegIcon from '@mui/icons-material/HowToReg';
import { useCallback, useEffect, useState } from 'react';
import { fetchDashboard } from '../api/endpoints';
import { getErrorPayload } from '../api/client';
import dayjs from 'dayjs';

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setError('');
    try {
      const res = await fetchDashboard();
      setData(res.data);
    } catch (err) {
      setData(null);
      setError(getErrorPayload(err).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  const attendanceLabel =
    data?.attendanceStatus === 'CHECKED_IN' ? 'Checked In' : 'Not Yet Checked In';

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Dashboard
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Today: {dayjs().format('dddd, MMMM D, YYYY')}
      </Typography>

      {error ? <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert> : null}

      {data ? (
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 4 }}>
            <Card>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                  <EventAvailableIcon color="primary" />
                  <Typography variant="overline" color="text.secondary">
                    Today&apos;s appointments
                  </Typography>
                </Box>
                <Typography variant="h3">{data.todayAppointmentCount}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid size={{ xs: 12, md: 4 }}>
            <Card>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                  <CardMembershipIcon color="primary" />
                  <Typography variant="overline" color="text.secondary">
                    Subscription
                  </Typography>
                </Box>
                <Typography variant="h5">{data.subscriptionStatus}</Typography>
                {data.currentPlan?.name ? (
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                    Plan: {data.currentPlan.name}
                  </Typography>
                ) : null}
              </CardContent>
            </Card>
          </Grid>
          <Grid size={{ xs: 12, md: 4 }}>
            <Card>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                  <HowToRegIcon color="primary" />
                  <Typography variant="overline" color="text.secondary">
                    Attendance
                  </Typography>
                </Box>
                <Typography variant="h5">{attendanceLabel}</Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      ) : null}
    </Box>
  );
}
