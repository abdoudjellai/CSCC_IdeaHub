import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { queryOne, run } from '../db.js'
import { signToken, requireAuth } from '../middleware/auth.js'

const router = Router()

// BR02: public registration always creates a member account
router.post('/register', (req, res) => {
  const { username, email, password, full_name } = req.body || {}
  if (!username || !email || !password) {
    return res.status(400).json({ error: 'username, email and password are required' })
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' })
  }
  if (!/^[a-zA-Z0-9_]{3,30}$/.test(username)) {
    return res.status(400).json({ error: 'Username must be 3-30 chars (letters, digits, underscore)' })
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Invalid email address' })
  }

  // BR01: unique email and username
  const dup = queryOne('SELECT username, email FROM users WHERE username = ? OR email = ?', [username, email])
  if (dup) {
    const field = dup.username === username ? 'username' : 'email'
    return res.status(409).json({ error: `That ${field} is already taken` })
  }

  const hash = bcrypt.hashSync(password, 10)
  const info = run(
    `INSERT INTO users (username, email, password_hash, full_name, role) VALUES (?, ?, ?, ?, 'member')`,
    [username, email, hash, full_name || '']
  )

  const user = queryOne(
    'SELECT id, username, email, full_name, bio, avatar_url, role, created_at FROM users WHERE id = ?',
    [info.lastInsertRowid]
  )
  res.status(201).json({ token: signToken(user), user })
})

router.post('/login', (req, res) => {
  const { username, password } = req.body || {}
  if (!username || !password) {
    return res.status(400).json({ error: 'username and password are required' })
  }
  const user = queryOne('SELECT * FROM users WHERE username = ? OR email = ?', [username, username])
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: 'Invalid credentials' })
  }
  const { password_hash, ...safe } = user
  res.json({ token: signToken(user), user: safe })
})

router.get('/me', requireAuth, (req, res) => {
  const user = queryOne(
    'SELECT id, username, email, full_name, bio, avatar_url, role, created_at FROM users WHERE id = ?',
    [req.user.id]
  )
  if (!user) return res.status(404).json({ error: 'User not found' })
  res.json({ user })
})

export default router
