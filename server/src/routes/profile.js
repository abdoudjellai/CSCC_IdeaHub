import { Router } from 'express'
import { queryOne, run } from '../db.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()

// Members manage their own profile; admin can too (BR08)
router.put('/', requireAuth, (req, res) => {
  const { full_name, bio, avatar_url } = req.body || {}
  const fields = []
  const values = []
  for (const [col, val] of [
    ['full_name', full_name],
    ['bio', bio],
    ['avatar_url', avatar_url]
  ]) {
    if (val !== undefined) {
      fields.push(`${col} = ?`)
      values.push(val)
    }
  }
  if (fields.length === 0) return res.status(400).json({ error: 'No fields to update' })
  values.push(req.user.id)
  run(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, values)
  const user = queryOne(
    'SELECT id, username, email, full_name, bio, avatar_url, role, created_at FROM users WHERE id = ?',
    [req.user.id]
  )
  res.json({ user })
})

export default router
