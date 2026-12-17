import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api.js'
import { useAuth } from '../context/AuthContext.jsx'

export default function MyIdeas() {
  const { token } = useAuth()
  const [ideas, setIdeas] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => { load() }, [])

  async function load() {
    setLoading(true)
    try {
      const data = await api('/ideas/mine', { token })
      setIdeas(data.ideas)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="section">
      <div className="section-header">
        <div>
          <div className="section-label">Your Submissions</div>
          <h1 className="section-title" style={{ marginBottom: 0 }}>My Ideas</h1>
        </div>
        <Link to="/propose" className="btn btn-primary">+ New Idea</Link>
      </div>

      {loading ? (
        <p>Loading...</p>
      ) : ideas.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">💡</div>
          <h3>No ideas yet</h3>
          <p>Propose your first idea to get started.</p>
          <Link to="/propose" className="btn btn-primary" style={{ marginTop: '1rem' }}>Propose an Idea</Link>
        </div>
      ) : (
        <div className="idea-list">
          {ideas.map((idea) => (
            <div key={idea.id} className="idea-row">
              <div className="idea-row-info">
                <Link to={`/ideas/${idea.id}`} className="idea-row-title">{idea.title}</Link>
                <div className="idea-row-meta">
                  <span className="badge badge-category">{idea.category}</span>
                  <span>{new Date(idea.created_at + 'Z').toLocaleDateString()}</span>
                  <span>▲ {idea.vote_count} votes</span>
                  <span>💬 {idea.comment_count} comments</span>
                </div>
              </div>
              <div className="idea-row-actions">
                <span className={`badge badge-${idea.status}`}>{idea.status}</span>
                {idea.rejection_reason && (
                  <span style={{ fontSize: '0.8rem', color: 'var(--danger)', maxWidth: 200 }}>
                    {idea.rejection_reason}
                  </span>
                )}
                <Link to={`/ideas/${idea.id}`} className="btn btn-outline btn-sm">View</Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
