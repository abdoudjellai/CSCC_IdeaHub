import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api.js'
import { useAuth } from '../context/AuthContext.jsx'

export default function AdminDashboard() {
  const { token } = useAuth()
  const [ideas, setIdeas] = useState([])
  const [stats, setStats] = useState(null)
  const [filter, setFilter] = useState('pending')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(true)

  function showSuccess(msg) {
    setSuccess(msg)
    setTimeout(() => setSuccess(''), 3000)
  }

  useEffect(() => { load() }, [filter])

  async function load() {
    setLoading(true)
    setError('')
    try {
      const data = await api(`/ideas/admin/list?status=${filter}`, { token })
      setIdeas(data.ideas)
      const all = await api('/ideas/admin/list?status=all', { token })
      const total = all.ideas.length
      const pending = all.ideas.filter((i) => i.status === 'pending').length
      const approved = all.ideas.filter((i) => i.status === 'approved').length
      const rejected = all.ideas.filter((i) => i.status === 'rejected').length
      setStats({ total, pending, approved, rejected })
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  async function approve(ideaId) {
    try {
      await api(`/ideas/${ideaId}/approve`, { method: 'POST', token })
      showSuccess('Idea approved and published to the feed.')
      load()
    } catch (e) { setError(e.message) }
  }

  async function reject(ideaId) {
    const reason = prompt('Reason for rejection:')
    if (!reason) return
    try {
      await api(`/ideas/${ideaId}/reject`, { method: 'POST', body: { reason }, token })
      showSuccess('Idea rejected. The author will see the reason in My Ideas.')
      load()
    } catch (e) { setError(e.message) }
  }

  async function toggleFeature(idea) {
    try {
      await api(`/ideas/${idea.id}/toggle-featured`, { method: 'POST', token })
      showSuccess(idea.is_featured ? 'Idea unfeatured.' : 'Idea featured — it will appear first in the feed.')
      load()
    } catch (e) { setError(e.message) }
  }

  async function archive(ideaId) {
    if (!confirm('Archive this idea?')) return
    try {
      await api(`/ideas/${ideaId}/archive`, { method: 'POST', token })
      showSuccess('Idea archived. It no longer appears in the feed.')
      load()
    } catch (e) { setError(e.message) }
  }

  if (loading) return <div className="section"><p>Loading...</p></div>

  return (
    <section className="section">
      <div className="section-header">
        <div>
          <div className="section-label">Admin Panel</div>
          <h1 className="section-title" style={{ marginBottom: 0 }}>Dashboard</h1>
        </div>
      </div>

      {error && <div className="form-error" style={{ marginTop: '1rem' }}>{error}</div>}
      {success && <div className="form-success" style={{ marginTop: '1rem' }}>✅ {success}</div>}

      {stats && (
        <div className="stats-row" style={{ marginTop: '1.5rem' }}>
          <div className="stat-card">
            <div className="stat-number">{stats.total}</div>
            <div className="stat-label">Total Ideas</div>
          </div>
          <div className="stat-card">
            <div className="stat-number" style={{ color: 'var(--warning)' }}>{stats.pending}</div>
            <div className="stat-label">Pending Review</div>
          </div>
          <div className="stat-card">
            <div className="stat-number" style={{ color: 'var(--success)' }}>{stats.approved}</div>
            <div className="stat-label">Approved</div>
          </div>
          <div className="stat-card">
            <div className="stat-number" style={{ color: 'var(--danger)' }}>{stats.rejected}</div>
            <div className="stat-label">Rejected</div>
          </div>
        </div>
      )}

      <div className="admin-card">
        <div className="admin-card-header">
          <h2>Idea Management</h2>
          <div className="feed-filters">
            <select value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="archived">Archived</option>
              <option value="all">All</option>
            </select>
          </div>
        </div>

        {ideas.length === 0 ? (
          <p style={{ color: 'var(--text-light)', padding: '2rem 0', textAlign: 'center' }}>
            No {filter} ideas found.
          </p>
        ) : (
          <div className="idea-list">
            {ideas.map((idea) => (
              <div key={idea.id} className="idea-row">
                <div className="idea-row-info">
                  <Link to={`/ideas/${idea.id}`} className="idea-row-title">{idea.title}</Link>
                  <div className="idea-row-meta">
                    <span className="badge badge-category">{idea.category}</span>
                    <span>by {idea.author_name || idea.username}</span>
                    <span>▲ {idea.vote_count}</span>
                    {idea.is_featured && <span className="badge badge-featured">★ Featured</span>}
                  </div>
                </div>
                <div className="idea-row-actions">
                  <span className={`badge badge-${idea.status}`}>{idea.status}</span>
                  {idea.status === 'pending' && (
                    <>
                      <button className="btn btn-success btn-sm" onClick={() => approve(idea.id)}>Approve</button>
                      <button className="btn btn-danger btn-sm" onClick={() => reject(idea.id)}>Reject</button>
                    </>
                  )}
                  {idea.status === 'approved' && (
                    <>
                      <button
                        className={`btn btn-sm ${idea.is_featured ? 'btn-outline' : 'btn-warning'}`}
                        onClick={() => toggleFeature(idea)}
                      >
                        {idea.is_featured ? 'Unfeature' : 'Feature'}
                      </button>
                      <button className="btn btn-outline btn-sm" onClick={() => archive(idea.id)}>Archive</button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
