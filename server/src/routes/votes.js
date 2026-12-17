import { Router } from 'express'
import { queryOne, run } from '../db.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()

// BR05: authenticated; BR06: one vote per user per idea; BR15: archived blocked
router.post('/:ideaId', requireAuth, (req, res) => {
  const idea = queryOne('SELECT * FROM ideas WHERE id = ?', [req.params.ideaId])
  if (!idea) return res.status(404).json({ error: 'Idea not found' })
  if (idea.status === 'archived') {
    return res.status(400).json({ error: 'Archived ideas cannot receive votes (BR15)' })
  }
  if (idea.status !== 'approved') {
    return res.status(400).json({ error: 'Only published ideas can be voted on' })
  }

  const existing = queryOne('SELECT id FROM votes WHERE user_id = ? AND idea_id = ?', [req.user.id, idea.id])
  if (existing) {
    return res.status(409).json({ error: 'You have already voted on this idea (BR06)' })
  }

  run('INSERT INTO votes (user_id, idea_id) VALUES (?, ?)', [req.user.id, idea.id])
  const count = queryOne('SELECT COUNT(*) AS n FROM votes WHERE idea_id = ?', [idea.id]).n
  res.status(201).json({ ok: true, vote_count: count })
})

// BR07: members can withdraw their votes
router.delete('/:ideaId', requireAuth, (req, res) => {
  const idea = queryOne('SELECT * FROM ideas WHERE id = ?', [req.params.ideaId])
  if (!idea) return res.status(404).json({ error: 'Idea not found' })

  const existing = queryOne('SELECT id FROM votes WHERE user_id = ? AND idea_id = ?', [req.user.id, idea.id])
  if (!existing) {
    return res.status(404).json({ error: 'You have not voted on this idea' })
  }
  run('DELETE FROM votes WHERE user_id = ? AND idea_id = ?', [req.user.id, idea.id])
  const count = queryOne('SELECT COUNT(*) AS n FROM votes WHERE idea_id = ?', [idea.id]).n
  res.json({ ok: true, vote_count: count })
})

// Check if current user has voted on an idea
router.get('/:ideaId/me', requireAuth, (req, res) => {
  const row = queryOne('SELECT id FROM votes WHERE user_id = ? AND idea_id = ?', [req.user.id, req.params.ideaId])
  res.json({ has_voted: !!row })
})

export default router
