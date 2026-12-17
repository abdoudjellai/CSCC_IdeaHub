import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api.js'
import { useAuth } from '../context/AuthContext.jsx'

const CATEGORIES = ['event', 'project', 'improvement', 'general']

export default function ProposeIdea() {
  const { token } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'project',
  })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    setError('')
    setSuccess('')
    try {
      await api('/ideas', { method: 'POST', body: form, token })
      setSuccess('Your idea has been submitted successfully! It is now pending review by an admin.')
      setForm({ title: '', description: '', category: 'project' })
      setTimeout(() => navigate('/my-ideas'), 2500)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="section">
      <div className="section-header" style={{ justifyContent: 'center', textAlign: 'center' }}>
        <div>
          <div className="section-label">Share Your Vision</div>
          <h1 className="section-title" style={{ marginBottom: 0 }}>Propose an Idea</h1>
        </div>
      </div>

      <div className="card" style={{ maxWidth: 640, margin: '2rem auto' }}>
        {error && <div className="form-error">{error}</div>}
        {success && <div className="form-success">✅ {success}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Title</label>
            <input
              type="text"
              name="title"
              value={form.title}
              onChange={handleChange}
              placeholder="A clear, concise title for your idea"
              required
            />
          </div>
          <div className="form-group">
            <label>Description</label>
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              placeholder="Describe your idea in detail — what it is, why it matters, and how it could work..."
              required
            />
          </div>
          <div className="form-group">
            <label>Category</label>
            <select name="category" value={form.category} onChange={handleChange}>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>
              ))}
            </select>
          </div>
          <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
            {loading ? 'Submitting...' : 'Submit Idea'}
          </button>
        </form>
      </div>
    </section>
  )
}
