import express from 'express'
import cors from 'cors'
import { initDb } from './db.js'

import authRoutes from './routes/auth.js'
import profileRoutes from './routes/profile.js'
import ideaRoutes from './routes/ideas.js'
import voteRoutes from './routes/votes.js'
import commentRoutes from './routes/comments.js'

const app = express()
const PORT = process.env.PORT || 3000

app.use(cors())
app.use(express.json())

app.get('/api/health', (req, res) => res.json({ ok: true, service: 'ideahub' }))

app.use('/api/auth', authRoutes)
app.use('/api/profile', profileRoutes)
app.use('/api/ideas', ideaRoutes)
app.use('/api/votes', voteRoutes)
app.use('/api/comments', commentRoutes)

app.use((req, res) => res.status(404).json({ error: 'Not found' }))

app.use((err, req, res, next) => {
  console.error(err)
  res.status(500).json({ error: 'Internal server error' })
})

initDb().then(() => {
  app.listen(PORT, () => {
    console.log(`IdeaHub API running at http://localhost:${PORT}`)
  })
})
