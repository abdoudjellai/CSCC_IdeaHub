import { Router } from 'express'
import { queryAll, queryOne, run } from '../db.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()

// List comments for an idea (public for approved ideas)
router.get('/:ideaId', (req, res) => {
  const idea = queryOne('SELECT * FROM ideas WHERE id = ?', [req.params.ideaId])
  if (!idea) return res.status(404).json({ error: 'Idea not found' })
  if (idea.status !== 'approved') {
    return res.status(404).json({ error: 'Idea not found' })
  }
  const rows = queryAll(
    `SELECT c.*, u.username, u.full_name AS author_name, u.avatar_url AS author_avatar
     FROM comments c JOIN users u ON u.id = c.user_id
     WHERE c.idea_id = ? ORDER BY c.created_at ASC`,
    [idea.id]
  )
  res.json({ comments: rows })
})

// BR05: authenticated; BR15: archived blocked
router.post('/:ideaId', requireAuth, (req, res) => {
  const { content } = req.body || {}
  if (!content?.trim()) {
    return res.status(400).json({ error: 'Comment content is required' })
  }
  const idea = queryOne('SELECT * FROM ideas WHERE id = ?', [req.params.ideaId])
  if (!idea) return res.status(404).json({ error: 'Idea not found' })
  if (idea.status === 'archived') {
    return res.status(400).json({ error: 'Archived ideas cannot receive comments (BR15)' })
  }
  if (idea.status !== 'approved') {
    return res.status(400).json({ error: 'Only published ideas can be commented on' })
  }

  const info = run('INSERT INTO comments (user_id, idea_id, content) VALUES (?, ?, ?)', [req.user.id, idea.id, content.trim()])

  const row = queryOne(
    `SELECT c.*, u.username, u.full_name AS author_name, u.avatar_url AS author_avatar
     FROM comments c JOIN users u ON u.id = c.user_id WHERE c.id = ?`,
    [info.lastInsertRowid]
  )
  res.status(201).json({ comment: row })
})

// BR08: members edit own; admin can moderate
router.put('/:id', requireAuth, (req, res) => {
  const comment = queryOne('SELECT * FROM comments WHERE id = ?', [req.params.id])
  if (!comment) return res.status(404).json({ error: 'Comment not found' })
  if (comment.user_id !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'You can only edit your own comments' })
  }
  const { content } = req.body || {}
  if (!content?.trim()) return res.status(400).json({ error: 'Comment content is required' })
  run("UPDATE comments SET content = ?, updated_at = datetime('now') WHERE id = ?", [content.trim(), comment.id])
  const row = queryOne(
    `SELECT c.*, u.username, u.full_name AS author_name, u.avatar_url AS author_avatar
     FROM comments c JOIN users u ON u.id = c.user_id WHERE c.id = ?`,
    [comment.id]
  )
  res.json({ comment: row })
})

// BR08: members delete own; admin can moderate
router.delete('/:id', requireAuth, (req, res) => {
  const comment = queryOne('SELECT * FROM comments WHERE id = ?', [req.params.id])
  if (!comment) return res.status(404).json({ error: 'Comment not found' })
  if (comment.user_id !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'You can only delete your own comments' })
  }
  run('DELETE FROM comments WHERE id = ?', [comment.id])
  res.json({ ok: true })
})

export default router
