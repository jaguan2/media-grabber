import { Box } from '@mui/material'
import { Logo } from './Logo'
import { navigate } from '../../utils/navigation'

/** Wordmark in a full-width band with responsive page gutters. */
export function Header({ onGoHome, page }) {
  return (
    <Box
      component="header"
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 1,
        width: '100%',
        px: { xs: 2, sm: 3, md: '4%', lg: '5%' },
        py: { xs: 1.5, sm: 2 },
        borderBottom: (theme) => `1px solid ${theme.app.border}`,
      }}
    >
      <Logo onGoHome={onGoHome} />
      <Box component="nav" aria-label="Main navigation" sx={{ display: 'flex', gap: 0.5 }}>
        {[
          ['/', 'Downloader', 'download'],
          ['/instagram', 'Instagram viewer', 'instagram'],
        ].map(([href, label, key]) => (
          <Box
            key={key}
            component="a"
            href={href}
            aria-current={page === key ? 'page' : undefined}
            onClick={(event) => {
              if (
                event.metaKey ||
                event.ctrlKey ||
                event.shiftKey ||
                event.altKey ||
                event.button !== 0
              )
                return
              event.preventDefault()
              if (href === '/') onGoHome()
              else navigate(href)
            }}
            sx={{
              minHeight: 40,
              display: 'inline-flex',
              alignItems: 'center',
              px: 1.4,
              fontSize: 12,
              textDecoration: 'none',
              borderRadius: '9px',
              color: page === key ? '#ae244d' : 'text.secondary',
              bgcolor: page === key ? '#fff0f4' : 'transparent',
              '&:hover': { bgcolor: '#eeece8' },
              '&:focus-visible': { outline: '2px solid #ff004f', outlineOffset: 2 },
            }}
          >
            {label}
          </Box>
        ))}
      </Box>
    </Box>
  )
}
