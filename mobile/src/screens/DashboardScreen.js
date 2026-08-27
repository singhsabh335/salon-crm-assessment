import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../auth/AuthContext';
import { fetchDashboard } from '../api/endpoints';
import { getErrorPayload } from '../api/client';
import { colors } from '../theme';

export default function DashboardScreen() {
  const { user, logout } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setError('');
    try {
      const res = await fetchDashboard();
      setData(res.data);
    } catch (err) {
      const payload = getErrorPayload(err);
      setData(null);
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

  const attendanceLabel =
    data?.attendanceStatus === 'CHECKED_IN' ? 'Checked In' : 'Not Yet Checked In';

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
    >
      <Text style={styles.hello}>Hello, {user?.name}</Text>
      <Text style={styles.role}>{user?.role}</Text>

      {user?.role === 'SUPER_ADMIN' ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Mobile scope</Text>
          <Text style={styles.body}>
            Super Admin operations live on the web panel. This app is for salon staff check-in
            and today’s appointments.
          </Text>
        </View>
      ) : null}

      {error ? <Text style={styles.error}>{error}</Text> : null}

      {loading && !data ? (
        <ActivityIndicator color={colors.accent} style={{ marginTop: 24 }} />
      ) : null}

      {data ? (
        <>
          <View style={styles.card}>
            <Text style={styles.metricLabel}>Today’s appointment count</Text>
            <Text style={styles.metric}>{data.todayAppointmentCount}</Text>
          </View>
          <View style={styles.card}>
            <Text style={styles.metricLabel}>Subscription status</Text>
            <Text style={styles.metric}>{data.subscriptionStatus}</Text>
            {data.currentPlan?.name ? (
              <Text style={styles.body}>Plan: {data.currentPlan.name}</Text>
            ) : null}
            <Text style={styles.note}>Validity is determined by the backend, not this app.</Text>
          </View>
          <View style={styles.card}>
            <Text style={styles.metricLabel}>Attendance status</Text>
            <Text style={styles.metric}>{attendanceLabel}</Text>
          </View>
        </>
      ) : null}

      <Pressable onPress={logout} style={styles.logout}>
        <Text style={styles.logoutText}>Log out</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20, paddingBottom: 40 },
  hello: { fontSize: 24, fontWeight: '700', color: colors.ink },
  role: { color: colors.muted, marginBottom: 20, marginTop: 4 },
  card: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 18,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardTitle: { fontWeight: '700', color: colors.ink, marginBottom: 8 },
  metricLabel: { color: colors.muted, fontSize: 13, textTransform: 'uppercase', letterSpacing: 0.6 },
  metric: { fontSize: 28, fontWeight: '700', color: colors.ink, marginTop: 6 },
  body: { color: colors.ink, lineHeight: 20 },
  note: { color: colors.muted, fontSize: 12, marginTop: 8 },
  error: { color: colors.danger, marginBottom: 12 },
  logout: { marginTop: 12, alignItems: 'center', padding: 12 },
  logoutText: { color: colors.accentDark, fontWeight: '700' },
});
