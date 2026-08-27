import { Platform } from 'react-native';
import Constants from 'expo-constants';

function hostFromExpo() {
  const hostUri = Constants.expoConfig?.hostUri || Constants.linkingUri || '';
  const host = String(hostUri)
    .replace(/^https?:\/\//, '')
    .split(':')[0]
    .split('/')[0];
  if (host && host !== 'localhost' && host !== '127.0.0.1' && host !== 'exp.host') {
    return host;
  }
  return null;
}

function isLoopback(url) {
  return /:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(url);
}

function rewriteLoopbackForAndroid(url) {
  const lanHost = hostFromExpo();
  if (lanHost) return url.replace(/localhost|127\.0\.0\.1/i, lanHost);
  return url.replace(/localhost|127\.0\.0\.1/i, '10.0.2.2');
}

function resolveApiUrl() {
  const configured = process.env.EXPO_PUBLIC_API_URL
    ? process.env.EXPO_PUBLIC_API_URL.replace(/\/$/, '')
    : null;

  if (configured && !(Platform.OS === 'android' && isLoopback(configured))) {
    return configured;
  }

  if (configured && Platform.OS === 'android' && isLoopback(configured)) {
    return rewriteLoopbackForAndroid(configured);
  }

  const lanHost = hostFromExpo();
  if (lanHost) return `http://${lanHost}:4000`;
  if (Platform.OS === 'android') return 'http://10.0.2.2:4000';
  return 'http://localhost:4000';
}

export const API_URL = resolveApiUrl();
