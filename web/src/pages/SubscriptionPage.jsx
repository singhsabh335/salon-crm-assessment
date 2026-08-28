import {
  Alert,
  Box,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Grid,
  Typography,
} from '@mui/material';
import { useCallback, useEffect, useState } from 'react';
import { fetchSubscriptionStatus } from '../api/endpoints';
import { getErrorPayload } from '../api/client';
import dayjs from 'dayjs';

export default function SubscriptionPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setError('');
    setLoading(true);
    try {
      const res = await fetchSubscriptionStatus();
      setData(res.data);
    } catch (err) {
      setError(getErrorPayload(err).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const statusColor =
    data?.subscriptionStatus === 'ACTIVE'
      ? 'success'
      : data?.subscriptionStatus === 'EXPIRED'
        ? 'error'
        : 'default';

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Subscription
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Owner-only view. Status is computed server-side from subscription dates.
      </Typography>

      {error ? <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert> : null}

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress />
        </Box>
      ) : data ? (
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 6 }}>
            <Card>
              <CardContent>
                <Typography variant="overline" color="text.secondary">
                  Status
                </Typography>
                <Box sx={{ mt: 1 }}>
                  <Chip label={data.subscriptionStatus} color={statusColor} />
                </Box>
              </CardContent>
            </Card>
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <Card>
              <CardContent>
                <Typography variant="overline" color="text.secondary">
                  Current plan
                </Typography>
                <Typography variant="h5" sx={{ mt: 1 }}>
                  {data.currentPlan?.name || 'None'}
                </Typography>
                {data.currentPlan?.price != null ? (
                  <Typography variant="body2" color="text.secondary">
                    ₹{data.currentPlan.price}
                  </Typography>
                ) : null}
              </CardContent>
            </Card>
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <Card>
              <CardContent>
                <Typography variant="overline" color="text.secondary">
                  Start date
                </Typography>
                <Typography variant="h6" sx={{ mt: 1 }}>
                  {data.subscriptionStartDate
                    ? dayjs(data.subscriptionStartDate).format('MMM D, YYYY')
                    : '—'}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <Card>
              <CardContent>
                <Typography variant="overline" color="text.secondary">
                  End date
                </Typography>
                <Typography variant="h6" sx={{ mt: 1 }}>
                  {data.subscriptionEndDate
                    ? dayjs(data.subscriptionEndDate).format('MMM D, YYYY')
                    : '—'}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      ) : null}
    </Box>
  );
}
