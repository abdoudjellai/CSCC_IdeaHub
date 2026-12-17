import { Router } from 'express'
import jwt from 'jsonwebtoken'
import { queryAll, queryOne, run } from '../db.js'
import { requireAuth, requireAdmin, JWT_SECRET } from '../middleware/auth.js'

const router = Router()

const CATEGORIES = ['event', 'project', 'improvement', 'general']

function ideaWithCounts(idea) {
  const votes = queryOne('SELECT COUNT(*) AS n FROM votes WHERE idea_id = ?', [idea.id]).n
  const comments = queryOne('SELECT COUNT(*) AS n FROM comments WHERE idea_id = ?', [idea.id]).n
  const author = queryOne('SELECT username, full_name, avatar_url FROM users WHERE id = ?', [idea.user_id])
  return { ...idea, vote_count: votes, comment_count: comments, author }
}

// ---- Public feed (BR04: only approved; BR11: featured first) ----
router.get('/', (req, res) => {
  const { q, category, sort = 'recent' } = req.query

  let sql = `
    SELECT i.*, u.username, u.full_name AS author_name, u.avatar_url AS author_avatar
    FROM ideas i JOIN users u ON u.id = i.user_id
    WHERE i.status = 'approved'`
  const params = []

  if (q) {
    sql += ` AND (i.title LIKE ? OR i.description LIKE ?)`
    params.push(`%${q}%`, `%${q}%`)
  }
  if (category && CATEGORIES.includes(category)) {
    sql += ` AND i.category = ?`
    params.push(category)
  }

  const order =
    sort === 'popularity'
      ? `(SELECT COUNT(*) FROM votes v WHERE v.idea_id = i.id) DESC`
      : 'i.published_at DESC'

  sql += ` ORDER BY i.is_featured DESC, ${order}`

  const rows = queryAll(sql, params)
  res.json({
    ideas: rows.map((r) => ({
      ...r,
      vote_count: queryOne('SELECT COUNT(*) AS n FROM votes WHERE idea_id = ?', [r.id]).n,
      comment_count: queryOne('SELECT COUNT(*) AS n FROM comments WHERE idea_id = ?', [r.id]).n
    }))
  })
})

// ---- My Ideas (BR08: own content only) — must be before /:id ----
router.get('/mine', requireAuth, (req, res) => {
  const rows = queryAll('SELECT * FROM ideas WHERE user_id = ? ORDER BY created_at DESC', [req.user.id])
  res.json({ ideas: rows.map(ideaWithCounts) })
})

// ---- Idea details (public if approved; owner/admin can see own) ----
router.get('/:id', (req, res) => {
  const idea = queryOne('SELECT * FROM ideas WHERE id = ?', [req.params.id])
  if (!idea) return res.status(404).json({ error: 'Idea not found' })

  if (idea.status !== 'approved') {
    const header = req.headers.authorization || ''
    const token = header.startsWith('Bearer ') ? header.slice(7) : null
    let allowed = false
    if (token) {
      try {
        const payload = jwt.verify(token, JWT_SECRET)
        allowed = payload.id === idea.user_id || payload.role === 'admin'
      } catch { /* invalid token */ }
    }
    if (!allowed) return res.status(404).json({ error: 'Idea not found' })
  }

  res.json({ idea: ideaWithCounts(idea) })
})

// ---- Propose an idea (BR03: starts pending; BR05: authenticated) ----
router.post('/', requireAuth, (req, res) => {
  const { title, description, category } = req.body || {}
  if (!title?.trim() || !description?.trim()) {
    return res.status(400).json({ error: 'title and description are required' })
  }
  const cat = CATEGORIES.includes(category) ? category : 'general'

  const info = run(
    'INSERT INTO ideas (user_id, title, description, category, status) VALUES (?, ?, ?, ?, ?)',
    [req.user.id, title.trim(), description.trim(), cat, 'pending']
  )

  const idea = queryOne('SELECT * FROM ideas WHERE id = ?', [info.lastInsertRowid])
  res.status(201).json({ idea: ideaWithCounts(idea) })
})

// ---- Edit own idea (BR13: rejected can be resubmitted; BR14: published returns to pending) ----
router.put('/:id', requireAuth, (req, res) => {
  const idea = queryOne('SELECT * FROM ideas WHERE id = ?', [req.params.id])
  if (!idea) return res.status(404).json({ error: 'Idea not found' })
  if (idea.user_id !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'You can only edit your own ideas' })
  }

  const { title, description, category } = req.body || {}
  const fields = []
  const values = []
  if (title?.trim()) { fields.push('title = ?'); values.push(title.trim()) }
  if (description?.trim()) { fields.push('description = ?'); values.push(description.trim()) }
  if (category && CATEGORIES.includes(category)) { fields.push('category = ?'); values.push(category) }
  if (fields.length === 0) return res.status(400).json({ error: 'No fields to update' })

  if (idea.status === 'approved') {
    fields.push("status = 'pending'")
    fields.push('is_featured = 0')
    fields.push('published_at = NULL')
    fields.push('rejection_reason = NULL')
  }
  if (idea.status === 'rejected') {
    fields.push("status = 'pending'")
    fields.push('rejection_reason = NULL')
  }
  fields.push("updated_at = datetime('now')")

  values.push(idea.id)
  run(`UPDATE ideas SET ${fields.join(', ')} WHERE id = ?`, values)

  const updated = queryOne('SELECT * FROM ideas WHERE id = ?', [idea.id])
  res.json({ idea: ideaWithCounts(updated) })
})

// ---- Withdraw own idea (BR08) ----
router.delete('/:id', requireAuth, (req, res) => {
  const idea = queryOne('SELECT * FROM ideas WHERE id = ?', [req.params.id])
  if (!idea) return res.status(404).json({ error: 'Idea not found' })
  if (idea.user_id !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'You can only delete your own ideas' })
  }
  run('DELETE FROM ideas WHERE id = ?', [idea.id])
  res.json({ ok: true })
})

// ---- Admin: list ideas by status (BR09) ----
router.get('/admin/list', requireAuth, requireAdmin, (req, res) => {
  const { status } = req.query
  let sql = `
    SELECT i.*, u.username, u.full_name AS author_name, u.avatar_url AS author_avatar
    FROM ideas i JOIN users u ON u.id = i.user_id`
  const params = []
  if (status && status !== 'all') {
    sql += ` WHERE i.status = ?`
    params.push(status)
  }
  sql += ` ORDER BY i.created_at DESC`
  const rows = queryAll(sql, params)
  res.json({ ideas: rows.map(ideaWithCounts) })
})

// ---- Admin: approve (BR09) ----
router.post('/:id/approve', requireAuth, requireAdmin, (req, res) => {
  const idea = queryOne('SELECT * FROM ideas WHERE id = ?', [req.params.id])
  if (!idea) return res.status(404).json({ error: 'Idea not found' })
  if (idea.status !== 'pending') {
    return res.status(400).json({ error: `Cannot approve idea in "${idea.status}" status` })
  }
  run(
    `UPDATE ideas SET status = 'approved', published_at = datetime('now'), updated_at = datetime('now') WHERE id = ?`,
    [idea.id]
  )
  const updated = queryOne('SELECT * FROM ideas WHERE id = ?', [idea.id])
  res.json({ idea: ideaWithCounts(updated) })
})

// ---- Admin: reject with reason (BR09, BR12) ----
router.post('/:id/reject', requireAuth, requireAdmin, (req, res) => {
  const { reason } = req.body || {}
  if (!reason?.trim()) {
    return res.status(400).json({ error: 'Rejection reason is required (BR12)' })
  }
  const idea = queryOne('SELECT * FROM ideas WHERE id = ?', [req.params.id])
  if (!idea) return res.status(404).json({ error: 'Idea not found' })
  if (idea.status !== 'pending') {
    return res.status(400).json({ error: `Cannot reject idea in "${idea.status}" status` })
  }
  run(
    `UPDATE ideas SET status = 'rejected', rejection_reason = ?, updated_at = datetime('now') WHERE id = ?`,
    [reason.trim(), idea.id]
  )
  const updated = queryOne('SELECT * FROM ideas WHERE id = ?', [idea.id])
  res.json({ idea: ideaWithCounts(updated) })
})

// ---- Admin: pin/unpin (BR10: only approved can be featured; BR11) ----
router.post('/:id/toggle-featured', requireAuth, requireAdmin, (req, res) => {
  const idea = queryOne('SELECT * FROM ideas WHERE id = ?', [req.params.id])
  if (!idea) return res.status(404).json({ error: 'Idea not found' })
  if (idea.status !== 'approved') {
    return res.status(400).json({ error: 'Only approved ideas can be featured (BR10)' })
  }
  run("UPDATE ideas SET is_featured = ?, updated_at = datetime('now') WHERE id = ?", [idea.is_featured ? 0 : 1, idea.id])
  const updated = queryOne('SELECT * FROM ideas WHERE id = ?', [idea.id])
  res.json({ idea: ideaWithCounts(updated) })
})

// ---- Admin: archive (BR15: archived cannot receive votes/comments) ----
router.post('/:id/archive', requireAuth, requireAdmin, (req, res) => {
  const idea = queryOne('SELECT * FROM ideas WHERE id = ?', [req.params.id])
  if (!idea) return res.status(404).json({ error: 'Idea not found' })
  run(
    `UPDATE ideas SET status = 'archived', is_featured = 0, updated_at = datetime('now') WHERE id = ?`,
    [idea.id]
  )
  const updated = queryOne('SELECT * FROM ideas WHERE id = ?', [idea.id])
  res.json({ idea: ideaWithCounts(updated) })
})

// ---- Admin: unpublish (approved -> pending) ----
router.post('/:id/unpublish', requireAuth, requireAdmin, (req, res) => {
  const idea = queryOne('SELECT * FROM ideas WHERE id = ?', [req.params.id])
  if (!idea) return res.status(404).json({ error: 'Idea not found' })
  if (idea.status !== 'approved') {
    return res.status(400).json({ error: 'Only approved ideas can be unpublished' })
  }
  run(
    `UPDATE ideas SET status = 'pending', is_featured = 0, published_at = NULL, updated_at = datetime('now') WHERE id = ?`,
    [idea.id]
  )
  const updated = queryOne('SELECT * FROM ideas WHERE id = ?', [idea.id])
  res.json({ idea: ideaWithCounts(updated) })
})

export default router
