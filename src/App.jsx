
import { RouterProvider } from 'react-router-dom'
import { ToastContainer } from 'react-toastify'
import { ThemeProvider, createTheme } from '@mui/material/styles'
import router from './routes'

const systemUserTheme = createTheme({
  typography: {
    fontFamily: "'Poppins', sans-serif",
  },
  palette: {
    primary: {
      main: '#0f172a',
    },
  },
  components: {
    MuiSelect: {
      defaultProps: {
        MenuProps: {
          anchorOrigin: {
            vertical: 'bottom',
            horizontal: 'left',
          },
          transformOrigin: {
            vertical: 'top',
            horizontal: 'left',
          },
          PaperProps: {
            sx: {
              mt: '6px',
              borderRadius: '12px',
              border: '1px solid #e2e8f0',
              bgcolor: '#ffffff',
              boxShadow: '0 12px 32px rgba(15, 23, 42, 0.12), 0 2px 6px rgba(15, 23, 42, 0.06)',
              maxHeight: 320,
            },
          },
        },
      },
      styleOverrides: {
        icon: {
          color: '#64748b',
          transition: 'transform 0.2s ease, color 0.15s ease',
        },
      },
    },
    MuiMenu: {
      styleOverrides: {
        paper: {
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          backgroundColor: '#ffffff',
          boxShadow: '0 12px 32px rgba(15, 23, 42, 0.12), 0 2px 6px rgba(15, 23, 42, 0.06)',
        },
        list: {
          padding: '6px',
          display: 'flex',
          flexDirection: 'column',
          gap: '2px',
        },
      },
    },
    MuiMenuItem: {
      styleOverrides: {
        root: {
          borderRadius: '8px',
          fontSize: '13px',
          fontWeight: 500,
          color: '#334155',
          padding: '8px 12px',
          minHeight: '36px',
          transition: 'background-color 0.15s ease, color 0.15s ease',
          '&:hover': {
            backgroundColor: '#f1f5f9',
            color: '#0f172a',
          },
          '&.Mui-selected': {
            backgroundColor: '#eff6ff',
            color: '#1d4ed8',
            fontWeight: 600,
          },
          '&.Mui-selected:hover': {
            backgroundColor: '#dbeafe',
          },
        },
      },
    },
    MuiAutocomplete: {
      styleOverrides: {
        paper: {
          marginTop: '6px',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          backgroundColor: '#ffffff',
          boxShadow: '0 12px 32px rgba(15, 23, 42, 0.12), 0 2px 6px rgba(15, 23, 42, 0.06)',
        },
        listbox: {
          padding: '6px',
          '& .MuiAutocomplete-option': {
            borderRadius: '8px',
            fontSize: '13px',
            fontWeight: 500,
            color: '#334155',
            padding: '8px 12px',
            minHeight: '36px',
            marginBottom: '2px',
            '&:last-child': {
              marginBottom: 0,
            },
            '&:hover': {
              backgroundColor: '#f1f5f9',
              color: '#0f172a',
            },
            '&[aria-selected="true"]': {
              backgroundColor: '#eff6ff',
              color: '#1d4ed8',
              fontWeight: 600,
            },
          },
        },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: '10px',
          '& .MuiOutlinedInput-notchedOutline': {
            borderColor: '#cbd5e1',
            transition: 'border-color 0.15s ease',
          },
          '&:hover .MuiOutlinedInput-notchedOutline': {
            borderColor: '#94a3b8',
          },
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
            borderColor: '#2563eb',
            borderWidth: '1.5px',
          },
        },
      },
    },
    MuiInputLabel: {
      styleOverrides: {
        root: {
          fontSize: '13px',
          color: '#64748b',
          '&.Mui-focused': {
            color: '#2563eb',
          },
        },
      },
    },
  },
});

function App() {
  return (
    <ThemeProvider theme={systemUserTheme}>
      <ToastContainer />
      <RouterProvider router={router} />
    </ThemeProvider>
  )
}

export default App
