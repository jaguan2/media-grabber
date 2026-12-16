import { useState } from 'react'
import { AppLayout } from './components/layout/AppLayout'
import { ScrapePage } from './pages/ScrapePage'
import { resolveLink } from './utils/api'
import { InstagramPage } from './pages/InstagramPage'
import { navigate, useAppLocation } from './utils/navigation'

export default function App() {
  const [state, setState] = useState({ status: 'idle' })
  const location = useAppLocation()
  const instagram = location.pathname === '/instagram' || location.pathname === '/instagram/'

  const handleFetch = async (url) => {
    setState({ status: 'loading' })
    try {
      const data = await resolveLink(url)
      setState({ status: 'done', data })
    } catch (err) {
      setState({ status: 'error', error: err.message })
    }
  }

  return (
    <AppLayout
      page={instagram ? 'instagram' : 'download'}
      onGoHome={() => {
        navigate('/')
        setState({ status: 'idle' })
      }}
    >
      {instagram ? (
        <InstagramPage
          search={location.search}
          onDownload={(url) => {
            navigate('/')
            handleFetch(url)
          }}
        />
      ) : (
        <ScrapePage state={state} onFetch={handleFetch} />
      )}
    </AppLayout>
  )
}
