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
  TextField,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import { useCallback, useEffect, useState } from 'react';
import {
  createAppointment,
  fetchAppointments,
  fetchClients,
  fetchServices,
  fetchStaff,
  updateAppointmentStatus,
} from '../api/endpoints';
import { getErrorPayload } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { ROLES } from '../config';
import dayjs from 'dayjs';

const STATUSES = ['PENDING', 'CONFIRMED', 'CANCELLED', 'COMPLETED'];

function labelOf(value, keys = ['name']) {
  if (!value) return '—';
  if (typeof value === 'string') return value;
  for (const key of keys) {
    if (value[key]) return value[key];
  }
  return '—';
}

export default function AppointmentsPage() {
  const { user } = useAuth();
  const isOwner = user?.role === ROLES.SALON_OWNER;
  const [rows, setRows] = useState([]);
  const [clients, setClients] = useState([]);
  const [staff, setStaff] = useState([]);
  const [services, setServices] = useState([]);
  const [filterDate, setFilterDate] = useState(dayjs().format('YYYY-MM-DD'));
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({
    client: '',
    service: '',
    staff: '',
    date: dayjs().format('YYYY-MM-DD'),
    startTime: '10:00',
  });
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setError('');
    setLoading(true);
    try {
      const [apptRes, clientsRes, staffRes, servicesRes] = await Promise.all([
        fetchAppointments(filterDate),
        fetchClients(),
        fetchStaff(),
        fetchServices(),
      ]);
      setRows(apptRes.data.appointments || []);
      setClients(clientsRes.data.clients || []);
      setStaff(staffRes.data.staff || []);
      setServices(servicesRes.data.services || []);
    } catch (err) {
      setError(getErrorPayload(err).message);
    } finally {
      setLoading(false);
    }
  }, [filterDate]);

  useEffect(() => {
    load();
  }, [load]);

  const onCreate = async () => {
    setSubmitting(true);
    setError('');
    try {
      await createAppointment(form);
      setDialogOpen(false);
      setForm({ client: '', service: '', staff: '', date: dayjs().format('YYYY-MM-DD'), startTime: '10:00' });
      await load();
    } catch (err) {
      setError(getErrorPayload(err).message);
    } finally {
      setSubmitting(false);
    }
  };

  const onStatusChange = async (id, status) => {
    setError('');
    try {
      await updateAppointmentStatus(id, status);
      await load();
    } catch (err) {
      setError(getErrorPayload(err).message);
    }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Typography variant="h4">Appointments</Typography>
        <Stack direction="row" spacing={2} alignItems="center">
          <TextField
            label="Date"
            type="date"
            size="small"
            value={filterDate}
            onChange={(e) => setFilterDate(e.target.value)}
            InputLabelProps={{ shrink: true }}
          />
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setDialogOpen(true)}>
            New appointment
          </Button>
        </Stack>
      </Box>

      {error ? <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert> : null}

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress />
        </Box>
      ) : (
        <TableContainer sx={{ bgcolor: 'background.paper', borderRadius: 2, border: '1px solid #E4DDD3' }}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Status</TableCell>
                <TableCell>Client</TableCell>
                <TableCell>Service</TableCell>
                <TableCell>Staff</TableCell>
                <TableCell>Date</TableCell>
                <TableCell>Time</TableCell>
                {isOwner ? <TableCell>Actions</TableCell> : null}
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={isOwner ? 7 : 6} align="center">
                    No appointments for this date.
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((row) => (
                  <TableRow key={row._id} hover>
                    <TableCell>
                      <Chip label={row.status} size="small" color={row.status === 'CANCELLED' ? 'default' : 'primary'} variant="outlined" />
                    </TableCell>
                    <TableCell>{labelOf(row.client)}</TableCell>
                    <TableCell>{labelOf(row.service)}</TableCell>
                    <TableCell>{labelOf(row.staff)}</TableCell>
                    <TableCell>{row.date}</TableCell>
                    <TableCell>
                      {row.startTime} – {row.endTime}
                    </TableCell>
                    {isOwner ? (
                      <TableCell>
                        <Select
                          size="small"
                          value={row.status}
                          onChange={(e) => onStatusChange(row._id, e.target.value)}
                          sx={{ minWidth: 130 }}
                        >
                          {STATUSES.map((s) => (
                            <MenuItem key={s} value={s}>
                              {s}
                            </MenuItem>
                          ))}
                        </Select>
                      </TableCell>
                    ) : null}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Create appointment</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <FormControl fullWidth>
              <InputLabel>Client</InputLabel>
              <Select
                label="Client"
                value={form.client}
                onChange={(e) => setForm({ ...form, client: e.target.value })}
              >
                {clients.map((c) => (
                  <MenuItem key={c._id} value={c._id}>
                    {c.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <FormControl fullWidth>
              <InputLabel>Service</InputLabel>
              <Select
                label="Service"
                value={form.service}
                onChange={(e) => setForm({ ...form, service: e.target.value })}
              >
                {services.map((s) => (
                  <MenuItem key={s._id} value={s._id}>
                    {s.name} ({s.durationInMinutes} min)
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <FormControl fullWidth>
              <InputLabel>Staff</InputLabel>
              <Select
                label="Staff"
                value={form.staff}
                onChange={(e) => setForm({ ...form, staff: e.target.value })}
              >
                {staff.map((s) => (
                  <MenuItem key={s._id} value={s._id}>
                    {s.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <TextField
              label="Date"
              type="date"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              InputLabelProps={{ shrink: true }}
              fullWidth
            />
            <TextField
              label="Start time"
              type="time"
              value={form.startTime}
              onChange={(e) => setForm({ ...form, startTime: e.target.value })}
              InputLabelProps={{ shrink: true }}
              inputProps={{ step: 300 }}
              fullWidth
              helperText="Working hours: 09:00–20:00. End time is computed from service duration."
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={onCreate} disabled={submitting || !form.client || !form.service || !form.staff}>
            {submitting ? <CircularProgress size={22} /> : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
