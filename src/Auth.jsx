import { useState } from 'react'
import { supabase } from './supabaseClient'

const C = {
  pri: "#6C5CE7", priD: "#4834D4", priUL: "#E8E4FF",
  warm: "#FD79A8", text: "#1A1A2E", tm: "#636E72", bdr: "#E8E5F5",
  bg: "#F5F3FF", card: "#FFFFFF", acc: "#00CEC9",
  red: "#FF6B6B", grn: "#00B894",
}

export default function Auth() {
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [message, setMessage] = useState(null)

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setMessage(null)

    if (mode === 'login') {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) setError(error.message)
    } else {
      const { error } = await supabase.auth.signUp({ email, password })
      if (error) setError(error.message)
      else setMessage('Account created! Check your email for verification, or log in directly.')
    }
    setLoading(false)
  }

  return (
    <div style={{
      minHeight: '100vh', background: C.bg, display: 'flex', alignItems: 'center',
      justifyContent: 'center', padding: 20, fontFamily: "'Nunito', 'Segoe UI', sans-serif"
    }}>
      <div style={{
        background: C.card, borderRadius: 24, padding: '40px 36px', maxWidth: 420,
        width: '100%', boxShadow: '0 20px 60px rgba(108,92,231,0.12)',
        border: `1px solid ${C.bdr}`
      }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ fontSize: 48, marginBottom: 8 }}>💰</div>
          <h1 style={{
            margin: 0, fontSize: 28, fontWeight: 900, letterSpacing: -0.5,
            background: `linear-gradient(135deg, ${C.pri}, ${C.warm})`,
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent'
          }}>
            LoanBook Pro
          </h1>
          <p style={{ margin: '6px 0 0', fontSize: 14, color: C.tm }}>
            Professional loan management for your business
          </p>
        </div>

        {/* Toggle */}
        <div style={{
          display: 'flex', gap: 3, background: '#F0EDFF', borderRadius: 12,
          padding: 3, marginBottom: 24
        }}>
          {['login', 'signup'].map(m => (
            <button key={m} onClick={() => { setMode(m); setError(null); setMessage(null); }}
              style={{
                flex: 1, padding: '10px 16px', borderRadius: 9, border: 'none',
                background: mode === m ? C.pri : 'transparent',
                color: mode === m ? '#fff' : C.tm,
                fontWeight: 700, fontSize: 14, cursor: 'pointer', fontFamily: 'inherit',
                transition: 'all 0.2s', textTransform: 'capitalize'
              }}>
              {m === 'login' ? 'Log In' : 'Sign Up'}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: 16 }}>
            <label style={{
              display: 'block', fontSize: 11, fontWeight: 700, color: C.tm,
              marginBottom: 5, letterSpacing: 0.5, textTransform: 'uppercase'
            }}>Email</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)}
              placeholder="your@email.com" required
              style={{
                width: '100%', padding: '12px 14px', borderRadius: 10, fontSize: 14,
                border: `1.5px solid ${C.bdr}`, outline: 'none', fontFamily: 'inherit',
                background: '#FAFAFF', boxSizing: 'border-box', transition: 'border-color 0.2s'
              }}
              onFocus={e => e.target.style.borderColor = C.pri}
              onBlur={e => e.target.style.borderColor = C.bdr} />
          </div>

          <div style={{ marginBottom: 20 }}>
            <label style={{
              display: 'block', fontSize: 11, fontWeight: 700, color: C.tm,
              marginBottom: 5, letterSpacing: 0.5, textTransform: 'uppercase'
            }}>Password</label>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)}
              placeholder="Min 6 characters" required minLength={6}
              style={{
                width: '100%', padding: '12px 14px', borderRadius: 10, fontSize: 14,
                border: `1.5px solid ${C.bdr}`, outline: 'none', fontFamily: 'inherit',
                background: '#FAFAFF', boxSizing: 'border-box', transition: 'border-color 0.2s'
              }}
              onFocus={e => e.target.style.borderColor = C.pri}
              onBlur={e => e.target.style.borderColor = C.bdr} />
          </div>

          {error && (
            <div style={{
              background: '#FFF0F0', border: '1px solid #FFCCCC', borderRadius: 10,
              padding: '10px 14px', marginBottom: 16, fontSize: 13, color: '#CC3333', fontWeight: 600
            }}>
              {error}
            </div>
          )}

          {message && (
            <div style={{
              background: '#E6F9F3', border: '1px solid #A8E6CF', borderRadius: 10,
              padding: '10px 14px', marginBottom: 16, fontSize: 13, color: '#00856B', fontWeight: 600
            }}>
              {message}
            </div>
          )}

          <button type="submit" disabled={loading}
            style={{
              width: '100%', padding: '13px 24px', borderRadius: 12, border: 'none',
              background: `linear-gradient(135deg, ${C.pri}, ${C.priD})`, color: '#fff',
              fontSize: 15, fontWeight: 700, cursor: loading ? 'wait' : 'pointer',
              fontFamily: 'inherit', opacity: loading ? 0.6 : 1, transition: 'all 0.2s',
              letterSpacing: 0.3
            }}>
            {loading ? 'Please wait...' : mode === 'login' ? 'Log In' : 'Create Account'}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: 20, fontSize: 12, color: C.tm }}>
          {mode === 'login' ? "Don't have an account? " : "Already have an account? "}
          <button onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setError(null); setMessage(null); }}
            style={{
              background: 'none', border: 'none', color: C.pri, fontWeight: 700,
              cursor: 'pointer', fontFamily: 'inherit', fontSize: 12
            }}>
            {mode === 'login' ? 'Sign Up' : 'Log In'}
          </button>
        </p>
      </div>
    </div>
  )
}
