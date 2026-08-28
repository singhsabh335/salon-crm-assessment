import { createTheme } from '@mui/material/styles';

const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: '#1F6F5B', dark: '#155647', light: '#3D8F7A' },
    secondary: { main: '#C4A574' },
    background: { default: '#F4F1EC', paper: '#FFFFFF' },
    text: { primary: '#1F2A2E', secondary: '#5C6B70' },
    error: { main: '#B42318' },
  },
  typography: {
    fontFamily: '"Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
    h4: { fontWeight: 700 },
    h5: { fontWeight: 700 },
    h6: { fontWeight: 700 },
  },
  shape: { borderRadius: 12 },
  components: {
    MuiButton: {
      styleOverrides: {
        root: { textTransform: 'none', fontWeight: 600 },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: { border: '1px solid #E4DDD3' },
      },
    },
  },
});

export default theme;
