import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { api } from '../api.js'
import { useAuth } from '../context/AuthContext.jsx'

export default function IdeaDetails() {
  const { id } = useParams()
  const { token, isAuthenticated } = useAuth()
  const [idea, setIdea] = useState(null)
  const [comments, setComments] = useState([])
  const [hasVoted, setHasVoted] = useState(false)
  const [commentText, setCommentText] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => { load() }, [id])

  async function load() {
    setLoading(true)
    setError('')
    try {
      const data = await api(`/ideas/${id}`, { token })
      setIdea(data.idea)
      const cData = await api(`/comments/${id}`)
      setComments(cData.comments)
      if (token) {
        const vData = await api(`/votes/${id}/me`, { token })
        setHasVoted(vData.has_voted)
      }
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleVote() {
    if (!isAuthenticated) return alert('Please log in to vote')
    try {
      if (hasVoted) {
        await api(`/votes/${id}`, { method: 'DELETE', token })
        setHasVoted(false)
        setIdea((prev) => ({ ...prev, vote_count: prev.vote_count - 1 }))
      } else {
        await api(`/votes/${id}`, { method: 'POST', token })
        setHasVoted(true)
        setIdea((prev) => ({ ...prev, vote_count: prev.vote_count + 1 }))
      }
    } catch (e) {
      setError(e.message)
    }
  }

  async function handleComment(e) {
    e.preventDefault()
    if (!commentText.trim()) return
    if (!isAuthenticated) return alert('Please log in to comment')
    try {
      await api(`/comments/${id}`, { method: 'POST', body: { content: commentText }, token })
      setCommentText('')
      const cData = await api(`/comments/${id}`)
      setComments(cData.comments)
      setIdea((prev) => ({ ...prev, comment_count: prev.comment_count + 1 }))
    } catch (err) {
      setError(err.message)
    }
  }

  if (loading) return <div className="section"><p>Loading...</p></div>
  if (error && !idea) return <div className="section"><div className="form-error">{error}</div></div>
  if (!idea) return null

  return (
    <section className="section">
      <Link to="/" style={{ fontSize: '0.9rem', fontWeight: 500 }}>← Back to feed</Link>

      <div className="idea-detail" style={{ marginTop: '1.5rem' }}>
        <div className="idea-card-top" style={{ marginBottom: '1rem' }}>
          {idea.is_featured && <span className="badge badge-featured">★ Featured</span>}
          <span className="badge badge-category">{idea.category}</span>
        </div>
        <h1 className="idea-detail-title">{idea.title}</h1>
        <div className="idea-detail-meta">
          <div className="comment-avatar" style={{ width: 32, height: 32, fontSize: '0.75rem' }}>
            {(idea.author?.full_name || idea.author?.username)[0]?.toUpperCase()}
          </div>
          <span>{idea.author?.full_name || idea.author?.username}</span>
          <span>·</span>
          <span>{new Date(idea.published_at + 'Z').toLocaleDateString()}</span>
        </div>
        <div className="idea-detail-desc">{idea.description}</div>
        <div className="idea-detail-actions">
          <button className={`vote-btn ${hasVoted ? 'voted' : ''}`} onClick={handleVote}>
            ▲ {idea.vote_count} {hasVoted ? 'Voted' : 'Vote'}
          </button>
          <span style={{ color: 'var(--text-light)', fontSize: '0.9rem' }}>
            💬 {idea.comment_count} comments
          </span>
        </div>
      </div>

      <div className="comments-section">
        <h2>Discussion</h2>
        {error && <div className="form-error">{error}</div>}

        {isAuthenticated ? (
          <form className="comment-form" onSubmit={handleComment}>
            <textarea
              placeholder="Write a comment..."
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
            />
            <div style={{ marginTop: '0.75rem' }}>
              <button type="submit" className="btn btn-primary">Post Comment</button>
            </div>
          </form>
        ) : (
          <p style={{ color: 'var(--text-light)', marginBottom: '1rem', fontSize: '0.9rem' }}>
            <Link to="/login">Log in</Link> to join the discussion.
          </p>
        )}

        {comments.length === 0 ? (
          <p style={{ color: 'var(--text-light)' }}>No comments yet. Be the first to share your thoughts!</p>
        ) : (
          comments.map((c) => (
            <div key={c.id} className="comment">
              <div className="comment-avatar">{(c.author_name || c.username)[0]?.toUpperCase()}</div>
              <div className="comment-content">
                <div className="comment-header">
                  <span className="comment-author">{c.author_name || c.username}</span>
                  <span className="comment-time">{new Date(c.created_at + 'Z').toLocaleString()}</span>
                </div>
                <div className="comment-text">{c.content}</div>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  )
}
