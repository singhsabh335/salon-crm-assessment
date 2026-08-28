import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { useCallback, useEffect, useState } from 'react';
import { assignPlan, fetchPlans, fetchSalons, renewPlan, upgradePlan } from '../api/endpoints';
import { getErrorPayload } from '../api/client';
import dayjs from 'dayjs';

export default function SalonsPage() {
  const [salons, setSalons] = useState([]);
  const [plans, setPlans] = useState([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(true);
  const [dialog, setDialog] = useState({ open: false, action: '', salon: null });
  const [planId, setPlanId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setError('');
    setLoading(true);
    try {
      const [salonsRes, plansRes] = await Promise.all([fetchSalons(), fetchPlans()]);
      setSalons(salonsRes.data.salons || []);
      setPlans(plansRes.data.plans || []);
    } catch (err) {
      setError(getErrorPayload(err).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openAction = (action, salon) => {
    setDialog({ open: true, action, salon });
    setPlanId(salon.currentPlan?._id || plans[0]?._id || '');
    setSuccess('');
  };

  const onSubmit = async () => {
    setSubmitting(true);
    setError('');
    setSuccess('');
    const { action, salon } = dialog;
    try {
      if (action === 'assign') await assignPlan(salon._id, planId);
      else if (action === 'renew') await renewPlan(salon._id, planId || undefined);
      else if (action === 'upgrade') await upgradePlan(salon._id, planId);
      setSuccess(`${action.charAt(0).toUpperCase() + action.slice(1)} completed successfully.`);
      setDialog({ open: false, action: '', salon: null });
      await load();
    } catch (err) {
      setError(getErrorPayload(err).message);
    } finally {
      setSubmitting(false);
    }
  };

  const statusColor = (status) =>
    status === 'ACTIVE' ? 'success' : status === 'EXPIRED' ? 'error' : 'default';

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Salons
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        View all salons and assign, renew, or upgrade subscriptions.
      </Typography>

      {error ? <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert> : null}
      {success ? <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert> : null}

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress />
        </Box>
      ) : (
        <TableContainer sx={{ bgcolor: 'background.paper', borderRadius: 2, border: '1px solid #E4DDD3' }}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell>Plan</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>End date</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {salons.map((salon) => (
                <TableRow key={salon._id} hover>
                  <TableCell>{salon.name}</TableCell>
                  <TableCell>{salon.currentPlan?.name || '—'}</TableCell>
                  <TableCell>
                    <Chip label={salon.subscriptionStatus} size="small" color={statusColor(salon.subscriptionStatus)} />
                  </TableCell>
                  <TableCell>
                    {salon.subscriptionEndDate
                      ? dayjs(salon.subscriptionEndDate).format('MMM D, YYYY')
                      : '—'}
                  </TableCell>
                  <TableCell align="right">
                    <Stack direction="row" spacing={1} justifyContent="flex-end">
                      <Button size="small" onClick={() => openAction('assign', salon)}>
                        Assign
                      </Button>
                      <Button size="small" onClick={() => openAction('renew', salon)}>
                        Renew
                      </Button>
                      <Button size="small" onClick={() => openAction('upgrade', salon)}>
                        Upgrade
                      </Button>
                    </Stack>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <Dialog open={dialog.open} onClose={() => setDialog({ open: false, action: '', salon: null })} maxWidth="xs" fullWidth>
        <DialogTitle>
          {dialog.action === 'assign' && 'Assign plan'}
          {dialog.action === 'renew' && 'Renew subscription'}
          {dialog.action === 'upgrade' && 'Upgrade plan'}
          {dialog.salon ? ` — ${dialog.salon.name}` : ''}
        </DialogTitle>
        <DialogContent>
          <FormControl fullWidth sx={{ mt: 1 }}>
            <InputLabel>Plan</InputLabel>
            <Select label="Plan" value={planId} onChange={(e) => setPlanId(e.target.value)}>
              {plans.map((p) => (
                <MenuItem key={p._id} value={p._id}>
                  {p.name} (₹{p.price})
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialog({ open: false, action: '', salon: null })}>Cancel</Button>
          <Button variant="contained" onClick={onSubmit} disabled={submitting || (dialog.action !== 'renew' && !planId)}>
            {submitting ? <CircularProgress size={22} /> : 'Confirm'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
