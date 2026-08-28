import { Navigate, Outlet } from 'react-router-dom';
import {
  AppBar,
  Box,
  Button,
  CircularProgress,
  Container,
  Drawer,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Toolbar,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import DashboardIcon from '@mui/icons-material/Dashboard';
import EventIcon from '@mui/icons-material/Event';
import PeopleIcon from '@mui/icons-material/People';
import CardMembershipIcon from '@mui/icons-material/CardMembership';
import ListAltIcon from '@mui/icons-material/ListAlt';
import StoreIcon from '@mui/icons-material/Store';
import HistoryIcon from '@mui/icons-material/History';
import LogoutIcon from '@mui/icons-material/Logout';
import MenuIcon from '@mui/icons-material/Menu';
import { useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { ROLES } from '../config';

const DRAWER_WIDTH = 260;

function navItemsForRole(role) {
  if (role === ROLES.SUPER_ADMIN) {
    return [
      { to: '/plans', label: 'Plans', icon: ListAltIcon },
      { to: '/salons', label: 'Salons', icon: StoreIcon },
      { to: '/subscription-history', label: 'Subscription History', icon: HistoryIcon },
    ];
  }
  const items = [
    { to: '/dashboard', label: 'Dashboard', icon: DashboardIcon },
    { to: '/appointments', label: 'Appointments', icon: EventIcon },
    { to: '/clients', label: 'Clients', icon: PeopleIcon },
  ];
  if (role === ROLES.SALON_OWNER) {
    items.push({ to: '/subscription', label: 'Subscription', icon: CardMembershipIcon });
  }
  return items;
}

export default function AppLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = useMemo(() => navItemsForRole(user?.role), [user?.role]);

  const drawer = (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Box sx={{ p: 2.5, borderBottom: '1px solid', borderColor: 'divider' }}>
        <Typography variant="h6" color="primary">
          Salon CRM
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          {user?.name}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {user?.role?.replace(/_/g, ' ')}
        </Typography>
      </Box>
      <List sx={{ flex: 1, px: 1, py: 2 }}>
        {navItems.map(({ to, label, icon: Icon }) => (
          <ListItemButton
            key={to}
            component={Link}
            to={to}
            selected={location.pathname === to}
            onClick={() => setMobileOpen(false)}
            sx={{ borderRadius: 2, mb: 0.5 }}
          >
            <ListItemIcon sx={{ minWidth: 40 }}>
              <Icon fontSize="small" />
            </ListItemIcon>
            <ListItemText primary={label} />
          </ListItemButton>
        ))}
      </List>
      <Box sx={{ p: 2, borderTop: '1px solid', borderColor: 'divider' }}>
        <Button fullWidth startIcon={<LogoutIcon />} onClick={logout} color="inherit">
          Log out
        </Button>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
      <AppBar
        position="fixed"
        elevation={0}
        sx={{
          bgcolor: 'background.paper',
          color: 'text.primary',
          borderBottom: '1px solid',
          borderColor: 'divider',
          width: { md: `calc(100% - ${DRAWER_WIDTH}px)` },
          ml: { md: `${DRAWER_WIDTH}px` },
        }}
      >
        <Toolbar>
          {isMobile ? (
            <Button startIcon={<MenuIcon />} onClick={() => setMobileOpen(true)} sx={{ mr: 2 }}>
              Menu
            </Button>
          ) : null}
          <Typography variant="h6" sx={{ flexGrow: 1 }}>
            {navItems.find((item) => item.to === location.pathname)?.label || 'Salon CRM'}
          </Typography>
        </Toolbar>
      </AppBar>

      <Box component="nav" sx={{ width: { md: DRAWER_WIDTH }, flexShrink: { md: 0 } }}>
        <Drawer
          variant={isMobile ? 'temporary' : 'permanent'}
          open={isMobile ? mobileOpen : true}
          onClose={() => setMobileOpen(false)}
          ModalProps={{ keepMounted: true }}
          sx={{
            '& .MuiDrawer-paper': {
              width: DRAWER_WIDTH,
              boxSizing: 'border-box',
              borderRight: '1px solid',
              borderColor: 'divider',
            },
          }}
        >
          {drawer}
        </Drawer>
      </Box>

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          width: { md: `calc(100% - ${DRAWER_WIDTH}px)` },
          pt: 10,
          pb: 4,
        }}
      >
        <Container maxWidth="lg">
          <Outlet />
        </Container>
      </Box>
    </Box>
  );
}

export function ProtectedRoute({ allowedRoles, children }) {
  const { bootstrapping, isAuthenticated, user } = useAuth();

  if (bootstrapping) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
        <CircularProgress color="primary" />
      </Box>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={user.role === ROLES.SUPER_ADMIN ? '/plans' : '/dashboard'} replace />;
  }

  return children;
}

export function GuestRoute({ children }) {
  const { bootstrapping, isAuthenticated, user } = useAuth();

  if (bootstrapping) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
        <CircularProgress color="primary" />
      </Box>
    );
  }

  if (isAuthenticated) {
    return <Navigate to={user.role === ROLES.SUPER_ADMIN ? '/plans' : '/dashboard'} replace />;
  }

  return children;
}
