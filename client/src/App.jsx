import { useState } from 'react'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import { setAuthToken } from './api/client'

function App() {
  const [session, setSession] = useState(() => {
    try {
      const stored = window.sessionStorage.getItem('portal_session')
      if (!stored) return null
      const parsed = JSON.parse(stored)
      if (parsed?.token && parsed?.member) {
        setAuthToken(parsed.token)
        return parsed
      }
      return null
    } catch {
      window.sessionStorage.removeItem('portal_session')
      return null
    }
  })
  const [bootError, setBootError] = useState('')

  const handleLogin = (data) => {
    setBootError('')
    setSession(data)
    setAuthToken(data.token)
    window.sessionStorage.setItem('portal_session', JSON.stringify(data))
  }

  const handleLogout = () => {
    setSession(null)
    setAuthToken(null)
    window.sessionStorage.removeItem('portal_session')
  }

  if (session) {
    return <Dashboard user={session.member} onLogout={handleLogout} />
  }

  return <Login onLogin={handleLogin} bootError={bootError} />
}

export default App
