import { useEffect, useState } from 'react'

const location = () => ({ pathname: window.location.pathname, search: window.location.search })

export function navigate(to) {
  window.history.pushState(null, '', to)
  window.dispatchEvent(new PopStateEvent('popstate'))
  window.scrollTo({ top: 0, behavior: 'instant' })
}

export function useAppLocation() {
  const [current, setCurrent] = useState(location)
  useEffect(() => {
    const update = () => setCurrent(location())
    window.addEventListener('popstate', update)
    return () => window.removeEventListener('popstate', update)
  }, [])
  return current
}
