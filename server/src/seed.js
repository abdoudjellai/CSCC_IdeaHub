import bcrypt from 'bcryptjs'
import { initDb, queryOne, run } from './db.js'

const db = await initDb()

const existing = queryOne("SELECT id FROM users WHERE role = 'admin' LIMIT 1")
if (existing) {
  console.log('Owner account already exists — skipping seed.')
  process.exit(0)
}

const hash = bcrypt.hashSync('owner1234', 10)
run(
  `INSERT INTO users (username, email, password_hash, full_name, role)
   VALUES ('owner', 'owner@cscc.tech', ?, 'CSCC Owner', 'admin')`,
  [hash]
)

console.log('Seeded owner account: owner / owner1234 (role: admin)')
