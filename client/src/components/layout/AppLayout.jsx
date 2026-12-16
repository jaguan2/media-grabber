import { Box } from '@mui/material'
import { Header } from './Header'
import { Footer } from './Footer'

/** Full-width header/footer around a centered, readable content column. */
export function AppLayout({ onGoHome, page, children }) {
  return (
    <Box
      sx={{
        minHeight: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: 'background.default',
        backgroundImage: 'radial-gradient(ellipse at 85% 12%, rgba(255,0,79,.035), transparent 48%)',
        color: 'text.primary',
      }}
    >
      <Box
        component="a"
        href="#main-content"
        sx={{
          position: 'absolute',
          left: 12,
          top: -60,
          zIndex: 10,
          px: 2,
          py: 1,
          borderRadius: 1,
          bgcolor: 'primary.main',
          color: 'background.default',
          fontWeight: 500,
          textDecoration: 'none',
          transition: 'top 160ms ease',
          '&:focus-visible': { top: 12 },
        }}
      >
        Skip to main content
      </Box>

      <Header onGoHome={onGoHome} page={page} />
      <Box
        component="main"
        id="main-content"
        sx={{
          flex: 1,
          minWidth: 0,
          width: '100%',
          maxWidth: 1160,
          mx: 'auto',
          px: { xs: 2, sm: 3, md: 4 },
        }}
      >
        {children}
      </Box>
      <Footer />
    </Box>
  )
}
