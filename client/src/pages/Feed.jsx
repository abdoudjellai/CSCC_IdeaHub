import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api.js'
import { useAuth } from '../context/AuthContext.jsx'

const CATEGORIES = ['', 'event', 'project', 'improvement', 'general']

export default function Feed() {
  const { token, isAuthenticated } = useAuth()
  const [ideas, setIdeas] = useState([])
  const [q, setQ] = useState('')
  const [category, setCategory] = useState('')
  const [sort, setSort] = useState('recent')
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState(null)

  useEffect(() => { loadIdeas() }, [q, category, sort])

  useEffect(() => {
    api('/ideas').then((data) => {
      const total = data.ideas.length
      const totalVotes = data.ideas.reduce((s, i) => s + i.vote_count, 0)
      const totalComments = data.ideas.reduce((s, i) => s + i.comment_count, 0)
      setStats({ total, totalVotes, totalComments })
    }).catch(() => {})
  }, [])

  async function loadIdeas() {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (q) params.set('q', q)
      if (category) params.set('category', category)
      params.set('sort', sort)
      const data = await api(`/ideas?${params}`)
      setIdeas(data.ideas)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <section className="hero">
        <div className="hero-content">
          <span className="hero-badge">A Shared Innovation Centre</span>
          <h1>Your Destination for <em>New Ideas</em> and Innovative Solutions</h1>
          <p>From the initial sketch to the tested prototype. Propose, vote and discuss ideas with our community — all under one roof.</p>
          <div className="hero-buttons">
            <Link to="/propose" className="btn btn-primary btn-lg">Propose an Idea</Link>
            {isAuthenticated ? (
              <Link to="/my-ideas" className="btn btn-white btn-lg">My Ideas</Link>
            ) : (
              <Link to="/signup" className="btn btn-white btn-lg">Join the Community</Link>
            )}
          </div>
        </div>
      </section>

      {stats && (
        <section className="section" style={{ paddingTop: '0' }}>
          <div className="stats-row">
            <div className="stat-card">
              <div className="stat-number">{stats.total}</div>
              <div className="stat-label">Published Ideas</div>
            </div>
            <div className="stat-card">
              <div className="stat-number">{stats.totalVotes}</div>
              <div className="stat-label">Total Votes</div>
            </div>
            <div className="stat-card">
              <div className="stat-number">{stats.totalComments}</div>
              <div className="stat-label">Comments</div>
            </div>
          </div>
        </section>
      )}

      <section className="section" style={{ paddingTop: '0' }}>
        <div className="feed-header">
          <div>
            <div className="section-label">Recent Ideas</div>
            <h1 className="section-title" style={{ marginBottom: 0 }}>Explore the Feed</h1>
          </div>
          <div className="feed-filters">
            <input
              type="text"
              placeholder="Search ideas..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c || 'All categories'}</option>
              ))}
            </select>
            <select value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="recent">Most recent</option>
              <option value="popularity">Most popular</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="empty-state">
            <div className="empty-state-icon">⏳</div>
            <h3>Loading ideas...</h3>
          </div>
        ) : ideas.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">💡</div>
            <h3>No ideas found</h3>
            <p>Be the first to propose one!</p>
          </div>
        ) : (
          <div className="idea-grid">
            {ideas.map((idea) => (
              <div key={idea.id} className={`idea-card ${idea.is_featured ? 'idea-card-featured' : ''}`}>
                <div className="idea-card-top">
                  {idea.is_featured && <span className="badge badge-featured">★ Featured</span>}
                  <span className="badge badge-category">{idea.category}</span>
                </div>
                <div className="idea-card-title">
                  <Link to={`/ideas/${idea.id}`}>{idea.title}</Link>
                </div>
                <p className="idea-card-desc">{idea.description}</p>
                <div className="idea-card-footer">
                  <div className="idea-card-author">
                    <div className="comment-avatar" style={{ width: 28, height: 28, fontSize: '0.7rem' }}>
                      {(idea.author_name || idea.username)[0]?.toUpperCase()}
                    </div>
                    <span>{idea.author_name || idea.username}</span>
                  </div>
                  <div className="idea-card-stats">
                    <span>▲ {idea.vote_count}</span>
                    <span>💬 {idea.comment_count}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  )
}
