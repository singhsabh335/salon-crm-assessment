import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Location from 'expo-location';
import { checkIn } from '../api/endpoints';
import { getErrorPayload } from '../api/client';
import { colors } from '../theme';

const LOCATION_TIMEOUT_MS = 15000;

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      setTimeout(() => {
        const err = new Error('LOCATION_TIMEOUT');
        err.code = 'LOCATION_TIMEOUT';
        reject(err);
      }, ms);
    }),
  ]);
}

export default function CheckInScreen() {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);

  const onCheckIn = async () => {
    setBusy(true);
    setResult(null);
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== 'granted') {
        setResult({
          ok: false,
          title: 'Permission denied',
          message: 'Location permission is required to check in. Enable it in Settings and try again.',
        });
        return;
      }

      const servicesEnabled = await Location.hasServicesEnabledAsync();
      if (!servicesEnabled) {
        setResult({
          ok: false,
          title: 'GPS unavailable',
          message: 'Location services are turned off on this device.',
        });
        return;
      }

      let position;
      try {
        position = await withTimeout(
          Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
          LOCATION_TIMEOUT_MS
        );
      } catch (err) {
        if (err.code === 'LOCATION_TIMEOUT' || err.message === 'LOCATION_TIMEOUT') {
          setResult({
            ok: false,
            title: 'Location timeout',
            message: 'Could not get GPS coordinates in time. Move to an open area and try again.',
          });
          return;
        }
        setResult({
          ok: false,
          title: 'GPS unavailable',
          message: err.message || 'Could not read device location.',
        });
        return;
      }

      const latitude = position.coords.latitude;
      const longitude = position.coords.longitude;

      try {
        const res = await checkIn(latitude, longitude);
        setResult({
          ok: true,
          title: 'Check-in accepted',
          message: `Distance from salon: ${Math.round(res.data.attendance.distance)} m.`,
        });
      } catch (err) {
        const payload = getErrorPayload(err);
        if (payload.code === 'OUT_OF_RANGE') {
          setResult({
            ok: false,
            title: 'OUT_OF_RANGE',
            message: payload.message || 'You are outside the salon geo-fence.',
          });
          return;
        }
        setResult({
          ok: false,
          title: payload.code === 'NETWORK_ERROR' ? 'Network failure' : 'Check-in failed',
          message: payload.message,
        });
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Staff check-in</Text>
      <Text style={styles.body}>
        This app only sends your GPS coordinates. The server calculates distance with the
        Haversine formula and decides whether you are inside the salon radius.
      </Text>

      <Pressable style={styles.button} onPress={onCheckIn} disabled={busy}>
        {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Check In</Text>}
      </Pressable>

      {result ? (
        <View style={[styles.banner, result.ok ? styles.ok : styles.fail]}>
          <Text style={styles.bannerTitle}>{result.title}</Text>
          <Text style={styles.bannerBody}>{result.message}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F4F1EC', padding: 20 },
  title: { fontSize: 24, fontWeight: '700', color: '#1F2A2E', marginBottom: 8 },
  body: { color: '#5C6B70', lineHeight: 20, marginBottom: 24 },
  button: {
    backgroundColor: '#1F6F5B',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  buttonText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  banner: {
    marginTop: 20,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
  },
  ok: { backgroundColor: '#E7F4EF', borderColor: '#1F6F5B' },
  fail: { backgroundColor: '#FDECEC', borderColor: '#B42318' },
  bannerTitle: { fontWeight: '700', marginBottom: 4, color: '#1F2A2E' },
  bannerBody: { color: '#1F2A2E' },
});
