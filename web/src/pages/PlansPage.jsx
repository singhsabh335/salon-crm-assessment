import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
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
import { createPlan, fetchPlans, updatePlan } from '../api/endpoints';
import { getErrorPayload } from '../api/client';

const emptyForm = {
  name: '',
  price: '',
  durationInDays: '',
  maxStaff: '',
  maxAppointments: '',
};

export default function PlansPage() {
  const [rows, setRows] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setError('');
    setLoading(true);
    try {
      const res = await fetchPlans();
      setRows(res.data.plans || []);
    } catch (err) {
      setError(getErrorPayload(err).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditId(null);
    setForm(emptyForm);
    setDialogOpen(true);
  };

  const openEdit = (plan) => {
    setEditId(plan._id);
    setForm({
      name: plan.name,
      price: String(plan.price),
      durationInDays: String(plan.durationInDays),
      maxStaff: String(plan.maxStaff),
      maxAppointments: String(plan.maxAppointments),
    });
    setDialogOpen(true);
  };

  const onSubmit = async () => {
    setSubmitting(true);
    setError('');
    const payload = {
      name: form.name,
      price: Number(form.price),
      durationInDays: Number(form.durationInDays),
      maxStaff: Number(form.maxStaff),
      maxAppointments: Number(form.maxAppointments),
    };
    try {
      if (editId) {
        await updatePlan(editId, payload);
      } else {
        await createPlan(payload);
      }
      setDialogOpen(false);
      await load();
    } catch (err) {
      setError(getErrorPayload(err).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4">Plans</Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate}>
          Create plan
        </Button>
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
                <TableCell>Name</TableCell>
                <TableCell>Price</TableCell>
                <TableCell>Duration (days)</TableCell>
                <TableCell>Max staff</TableCell>
                <TableCell>Max appointments</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row._id} hover>
                  <TableCell>{row.name}</TableCell>
                  <TableCell>₹{row.price}</TableCell>
                  <TableCell>{row.durationInDays}</TableCell>
                  <TableCell>{row.maxStaff}</TableCell>
                  <TableCell>{row.maxAppointments}</TableCell>
                  <TableCell align="right">
                    <Button size="small" onClick={() => openEdit(row)}>
                      Edit
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{editId ? 'Update plan' : 'Create plan'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} fullWidth />
            <TextField label="Price" type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} fullWidth />
            <TextField label="Duration (days)" type="number" value={form.durationInDays} onChange={(e) => setForm({ ...form, durationInDays: e.target.value })} fullWidth />
            <TextField label="Max staff" type="number" value={form.maxStaff} onChange={(e) => setForm({ ...form, maxStaff: e.target.value })} fullWidth />
            <TextField label="Max appointments" type="number" value={form.maxAppointments} onChange={(e) => setForm({ ...form, maxAppointments: e.target.value })} fullWidth />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={onSubmit} disabled={submitting || !form.name}>
            {submitting ? <CircularProgress size={22} /> : editId ? 'Update' : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
