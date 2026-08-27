import React, { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { fetchTodayAppointments } from '../api/endpoints';
import { getErrorPayload } from '../api/client';
import { colors } from '../theme';

function labelOf(value, fallbackKeys) {
  if (!value) return '—';
  if (typeof value === 'string') return value;
  for (const key of fallbackKeys) {
    if (value[key]) return value[key];
  }
  return '—';
}

export default function TodayAppointmentsScreen() {
  const [rows, setRows] = useState([]);
  const [date, setDate] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setError('');
    try {
      const res = await fetchTodayAppointments();
      setRows(res.data.appointments || []);
      setDate(res.data.date || '');
    } catch (err) {
      const payload = getErrorPayload(err);
      setRows([]);
      setError(payload.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load();
    }, [load])
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Today’s appointments</Text>
      {date ? <Text style={styles.date}>{date} · read-only</Text> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {loading && rows.length === 0 ? <ActivityIndicator color={colors.accent} /> : null}
      <FlatList
        data={rows}
        keyExtractor={(item) => item._id}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
        contentContainerStyle={styles.list}
        ListEmptyComponent={!loading ? <Text style={styles.empty}>No appointments today.</Text> : null}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.status}>{item.status}</Text>
            <Text style={styles.line}>Client: {labelOf(item.client, ['name'])}</Text>
            <Text style={styles.line}>Service: {labelOf(item.service, ['name'])}</Text>
            <Text style={styles.line}>Staff: {labelOf(item.staff, ['name'])}</Text>
            <Text style={styles.line}>Date: {item.date}</Text>
            <Text style={styles.line}>
              {item.startTime} – {item.endTime}
            </Text>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: 20, paddingTop: 12 },
  title: { fontSize: 24, fontWeight: '700', color: colors.ink },
  date: { color: colors.muted, marginBottom: 12, marginTop: 4 },
  list: { paddingBottom: 32 },
  card: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  status: { fontWeight: '700', color: colors.accent, marginBottom: 8 },
  line: { color: colors.ink, marginBottom: 4 },
  error: { color: colors.danger, marginBottom: 8 },
  empty: { color: colors.muted, marginTop: 24 },
});
