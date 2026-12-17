import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

export default function Layout({ children }) {
  const { user, isAuthenticated, logout } = useAuth()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header className="navbar">
        <Link to="/" className="navbar-brand" onClick={() => setMenuOpen(false)}>
          <img src="/logo.jpg" alt="IdeaHub Logo" />
          <span>Idea<em>Hub</em></span>
        </Link>
        <nav className={`navbar-links ${menuOpen ? 'navbar-links-open' : ''}`}>
          <NavLink to="/" end onClick={() => setMenuOpen(false)}>Feed</NavLink>
          {isAuthenticated && <NavLink to="/propose" onClick={() => setMenuOpen(false)}>Propose</NavLink>}
          {isAuthenticated && <NavLink to="/my-ideas" onClick={() => setMenuOpen(false)}>My Ideas</NavLink>}
          {user?.role === 'admin' && <NavLink to="/admin" onClick={() => setMenuOpen(false)}>Dashboard</NavLink>}
        </nav>
        <div className="navbar-actions">
          {isAuthenticated ? (
            <>
              <Link to="/profile" className="btn btn-outline btn-sm navbar-profile-btn">
                {user.full_name || user.username}
              </Link>
              <button className="btn btn-sm navbar-logout-btn" onClick={handleLogout}>
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-outline btn-sm">Login</Link>
              <Link to="/signup" className="btn btn-primary btn-sm">Sign Up</Link>
            </>
          )}
          <button className="navbar-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label="Menu">
            <span /><span /><span />
          </button>
        </div>
      </header>

      <main style={{ flex: 1 }}>{children}</main>

      <footer className="footer">
        <div className="footer-grid">
          <div className="footer-col">
            <h4>IdeaHub</h4>
            <p>A community idea management platform where members propose projects, events and improvements, vote on published ideas and participate in discussions.</p>
          </div>
          <div className="footer-col">
            <h4>Quick Links</h4>
            <Link to="/">Public Feed</Link>
            <Link to="/propose">Propose an Idea</Link>
            <Link to="/my-ideas">My Ideas</Link>
            <Link to="/login">Login</Link>
          </div>
          <div className="footer-col">
            <h4>CSCC Tech Department</h4>
            <p>Empowering innovation through community collaboration and technical development.</p>
          </div>
        </div>
        <div className="footer-bottom">
          © 2025 IdeaHub — CSCC Tech Department. All Rights Reserved.
        </div>
      </footer>
    </div>
  )
}
