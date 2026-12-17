import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api.js'
import { useAuth } from '../context/AuthContext.jsx'

export default function Profile() {
  const { token, user, setAuth } = useAuth()
  const navigate = useNavigate()
  const [profile, setProfile] = useState(null)
  const [form, setForm] = useState({ full_name: '', email: '' })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (user) {
      setForm({ full_name: user.full_name || '', email: user.email || '' })
    }
  }, [user])

  async function loadProfile() {
    try {
      const data = await api('/profile', { token })
      setProfile(data)
      setForm({ full_name: data.full_name || '', email: data.email || '' })
    } catch (e) {
      setError(e.message)
    }
  }

  useEffect(() => { loadProfile() }, [token])

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  async function handleUpdate(e) {
    e.preventDefault()
    setLoading(true)
    setError('')
    setSuccess('')
    try {
      const data = await api('/profile', { method: 'PUT', body: form, token })
      setProfile(data)
      setAuth(token, data)
      setSuccess('Profile updated successfully')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleDelete() {
    if (!confirm('Are you sure you want to delete your account? This cannot be undone.')) return
    try {
      await api('/profile', { method: 'DELETE', token })
      navigate('/')
    } catch (e) {
      setError(e.message)
    }
  }

  if (!profile) return <div className="section"><p>Loading...</p></div>

  return (
    <section className="section">
      <div className="profile-header">
        <div className="profile-avatar">{(profile.full_name || profile.username)[0]?.toUpperCase()}</div>
        <div>
          <h1>{profile.full_name || profile.username}</h1>
          <p>@{profile.username} · {profile.role}</p>
        </div>
      </div>

      <div className="card" style={{ maxWidth: 560, margin: '2rem auto' }}>
        <h2 style={{ marginBottom: '1.5rem' }}>Edit Profile</h2>
        {error && <div className="form-error">{error}</div>}
        {success && <div className="form-success">{success}</div>}
        <form onSubmit={handleUpdate}>
          <div className="form-group">
            <label>Full Name</label>
            <input type="text" name="full_name" value={form.full_name} onChange={handleChange} />
          </div>
          <div className="form-group">
            <label>Email</label>
            <input type="email" name="email" value={form.email} onChange={handleChange} />
          </div>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>

      <div className="card" style={{ maxWidth: 560, margin: '0 auto', border: '1px solid #fca5a5', background: '#fef2f2' }}>
        <h2 style={{ color: 'var(--danger)', marginBottom: '0.5rem' }}>Danger Zone</h2>
        <p style={{ color: 'var(--text-light)', fontSize: '0.9rem', marginBottom: '1rem' }}>
          Deleting your account will remove all your data.
        </p>
        <button className="btn btn-danger" onClick={handleDelete}>Delete Account</button>
      </div>
    </section>
  )
}
