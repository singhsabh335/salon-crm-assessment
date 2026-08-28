import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider, CssBaseline } from '@mui/material';
import theme from './theme';
import { AuthProvider } from './auth/AuthContext';
import AppLayout, { GuestRoute, ProtectedRoute } from './components/AppLayout';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import AppointmentsPage from './pages/AppointmentsPage';
import ClientsPage from './pages/ClientsPage';
import SubscriptionPage from './pages/SubscriptionPage';
import PlansPage from './pages/PlansPage';
import SalonsPage from './pages/SalonsPage';
import SubscriptionHistoryPage from './pages/SubscriptionHistoryPage';
import { ROLES } from './config';

export default function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route
              path="/login"
              element={
                <GuestRoute>
                  <LoginPage />
                </GuestRoute>
              }
            />
            <Route
              element={
                <ProtectedRoute>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute allowedRoles={[ROLES.SALON_OWNER, ROLES.RECEPTIONIST]}>
                    <DashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/appointments"
                element={
                  <ProtectedRoute allowedRoles={[ROLES.SALON_OWNER, ROLES.RECEPTIONIST]}>
                    <AppointmentsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/clients"
                element={
                  <ProtectedRoute allowedRoles={[ROLES.SALON_OWNER, ROLES.RECEPTIONIST]}>
                    <ClientsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/subscription"
                element={
                  <ProtectedRoute allowedRoles={[ROLES.SALON_OWNER]}>
                    <SubscriptionPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/plans"
                element={
                  <ProtectedRoute allowedRoles={[ROLES.SUPER_ADMIN]}>
                    <PlansPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/salons"
                element={
                  <ProtectedRoute allowedRoles={[ROLES.SUPER_ADMIN]}>
                    <SalonsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/subscription-history"
                element={
                  <ProtectedRoute allowedRoles={[ROLES.SUPER_ADMIN]}>
                    <SubscriptionHistoryPage />
                  </ProtectedRoute>
                }
              />
            </Route>
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
