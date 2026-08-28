import {
  Alert,
  Box,
  Chip,
  CircularProgress,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { useCallback, useEffect, useState } from 'react';
import { fetchSalons, fetchSubscriptionHistory } from '../api/endpoints';
import { getErrorPayload } from '../api/client';
import dayjs from 'dayjs';

export default function SubscriptionHistoryPage() {
  const [rows, setRows] = useState([]);
  const [salons, setSalons] = useState([]);
  const [salonFilter, setSalonFilter] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setError('');
    setLoading(true);
    try {
      const [historyRes, salonsRes] = await Promise.all([
        fetchSubscriptionHistory(salonFilter || undefined),
        fetchSalons(),
      ]);
      setRows(historyRes.data.history || []);
      setSalons(salonsRes.data.salons || []);
    } catch (err) {
      setError(getErrorPayload(err).message);
    } finally {
      setLoading(false);
    }
  }, [salonFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const salonName = (salonRef) => {
    if (!salonRef) return '—';
    if (typeof salonRef === 'object' && salonRef.name) return salonRef.name;
    return salons.find((s) => s._id === salonRef)?.name || String(salonRef);
  };

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Subscription History
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        All assign, renew, and upgrade actions recorded by the backend.
      </Typography>

      <FormControl size="small" sx={{ minWidth: 240, mb: 2 }}>
        <InputLabel>Filter by salon</InputLabel>
        <Select
          label="Filter by salon"
          value={salonFilter}
          onChange={(e) => setSalonFilter(e.target.value)}
        >
          <MenuItem value="">All salons</MenuItem>
          {salons.map((s) => (
            <MenuItem key={s._id} value={s._id}>
              {s.name}
            </MenuItem>
          ))}
        </Select>
      </FormControl>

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
                <TableCell>Salon</TableCell>
                <TableCell>Plan</TableCell>
                <TableCell>Action</TableCell>
                <TableCell>Price</TableCell>
                <TableCell>Start</TableCell>
                <TableCell>End</TableCell>
                <TableCell>Created</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} align="center">
                    No history records.
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((row) => (
                  <TableRow key={row._id} hover>
                    <TableCell>{salonName(row.salonId)}</TableCell>
                    <TableCell>{row.planId?.name || '—'}</TableCell>
                    <TableCell>
                      <Chip label={row.action} size="small" variant="outlined" />
                    </TableCell>
                    <TableCell>₹{row.price}</TableCell>
                    <TableCell>{dayjs(row.startDate).format('MMM D, YYYY')}</TableCell>
                    <TableCell>{dayjs(row.endDate).format('MMM D, YYYY')}</TableCell>
                    <TableCell>{dayjs(row.createdAt).format('MMM D, YYYY HH:mm')}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Box>
  );
}
