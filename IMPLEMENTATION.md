# IdeaHub — Implementation Details

**Project:** IdeaHub — Community Idea Management Platform  
**Organization:** CSCC Tech Department  
**Date:** December 2025  
**Spec:** `IdeaHub_CSCC (2).pdf` (7-page system design document)

---

## 1. Technology Stack

| Layer | Technology | Reason |
|-------|-----------|--------|
| Backend | Node.js + Express | Lightweight, fast, well-documented REST framework |
| Database | SQLite (via sql.js) | Zero-config, file-based, survives restarts (NFR: Reliability) |
| Auth | JWT (jsonwebtoken) + bcryptjs | Stateless tokens; passwords hashed with bcrypt |
| Frontend | React 18 + Vite | Fast dev server, component-based, responsive |
| Routing | react-router-dom v6 | Client-side routing for SPA |
| Styling | Plain CSS (custom) | No framework overhead; responsive via media queries |

> The spec intentionally leaves technology unspecified. Node/Express + React was chosen for simplicity and beginner-friendliness.

---

## 2. Project Structure

```
CSCCtech/
├── package.json              # Root: concurrently runs server + client
├── .gitignore
├── IMPLEMENTATION.md         # This file
├── server/
│   ├── package.json
│   ├── data/
│   │   └── ideahub.db        # SQLite database file (auto-created)
│   └── src/
│       ├── index.js          # Express app entry point
│       ├── db.js             # sql.js init, schema, query helpers
│       ├── seed.js           # Seeds the owner/admin account
│       ├── middleware/
│       │   └── auth.js       # JWT sign/verify, requireAuth, requireAdmin
│       └── routes/
│           ├── auth.js       # /api/auth — register, login, me
│           ├── profile.js    # /api/profile — update own profile
│           ├── ideas.js      # /api/ideas — CRUD + admin actions
│           ├── votes.js      # /api/votes — vote, withdraw, check
│           └── comments.js   # /api/comments — CRUD + moderation
└── client/
    ├── package.json
    ├── vite.config.js        # Dev server + /api proxy to :3000
    ├── index.html
    └── src/
        ├── main.jsx          # React entry, BrowserRouter, AuthProvider
        ├── App.jsx           # Route definitions
        ├── api.js            # Fetch wrapper with auth header
        ├── styles.css        # All styles (responsive)
        ├── context/
        │   └── AuthContext.jsx  # Auth state, login/register/logout
        ├── components/
        │   └── Layout.jsx    # Navbar, footer, route outlet
        └── pages/
            ├── Feed.jsx          # Public feed with search/filter/sort
            ├── IdeaDetails.jsx   # Full idea + vote + comments
            ├── Login.jsx         # Login form
            ├── SignUp.jsx        # Registration form
            ├── Profile.jsx       # Edit name, bio, avatar
            ├── MyIdeas.jsx       # Track/edit/withdraw own ideas
            ├── ProposeIdea.jsx   # Submit new idea for review
            └── AdminDashboard.jsx # Review, approve, reject, pin, archive
```

---

## 3. Database Schema

Four tables matching the spec's ER diagram (Section 10):

### users
| Column | Type | Constraints |
|--------|------|-------------|
| id | INTEGER | PK, AUTOINCREMENT |
| username | TEXT | NOT NULL, UNIQUE (BR01) |
| email | TEXT | NOT NULL, UNIQUE (BR01) |
| password_hash | TEXT | NOT NULL (bcrypt) |
| full_name | TEXT | DEFAULT '' |
| bio | TEXT | DEFAULT '' |
| avatar_url | TEXT | DEFAULT '' |
| role | TEXT | CHECK IN ('member','admin') |
| created_at | TEXT | DEFAULT datetime('now') |

### ideas
| Column | Type | Constraints |
|--------|------|-------------|
| id | INTEGER | PK, AUTOINCREMENT |
| user_id | INTEGER | FK → users.id, ON DELETE CASCADE |
| title | TEXT | NOT NULL |
| description | TEXT | NOT NULL |
| category | TEXT | DEFAULT 'general' |
| status | TEXT | CHECK IN ('pending','approved','rejected','archived') |
| is_featured | INTEGER | DEFAULT 0 |
| rejection_reason | TEXT | NULL |
| created_at | TEXT | DEFAULT datetime('now') |
| published_at | TEXT | NULL |
| updated_at | TEXT | NULL |

### votes
| Column | Type | Constraints |
|--------|------|-------------|
| id | INTEGER | PK, AUTOINCREMENT |
| user_id | INTEGER | FK → users.id, ON DELETE CASCADE |
| idea_id | INTEGER | FK → ideas.id, ON DELETE CASCADE |
| created_at | TEXT | DEFAULT datetime('now') |
| — | — | UNIQUE(user_id, idea_id) (BR06) |

### comments
| Column | Type | Constraints |
|--------|------|-------------|
| id | INTEGER | PK, AUTOINCREMENT |
| user_id | INTEGER | FK → users.id, ON DELETE CASCADE |
| idea_id | INTEGER | FK → ideas.id, ON DELETE CASCADE |
| content | TEXT | NOT NULL |
| created_at | TEXT | DEFAULT datetime('now') |
| updated_at | TEXT | NULL |

**Persistence:** The database is stored as a file at `server/data/ideahub.db`. Every write operation triggers a full export to disk, so data survives application restarts (NFR: Reliability).

---

## 4. API Endpoints

### Auth (`/api/auth`)
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | /register | — | Register new member (BR01, BR02) |
| POST | /login | — | Login with username/email + password |
| GET | /me | Bearer | Get current user profile |

### Profile (`/api/profile`)
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| PUT | / | Bearer | Update full_name, bio, avatar_url (BR08) |

### Ideas (`/api/ideas`)
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | / | — | Public feed: approved ideas, featured first (BR04, BR11) |
| GET | /:id | — / Bearer | Idea details (public if approved; owner/admin for others) |
| POST | / | Bearer | Propose new idea → status=pending (BR03, BR05) |
| GET | /mine | Bearer | List own ideas with status (BR08) |
| PUT | /:id | Bearer | Edit own idea; approved→pending (BR14); rejected→pending (BR13) |
| DELETE | /:id | Bearer | Withdraw own idea (BR08) |
| GET | /admin/pending | Bearer+Admin | List pending ideas for review (BR09) |
| POST | /:id/approve | Bearer+Admin | Approve pending idea (BR09) |
| POST | /:id/reject | Bearer+Admin | Reject with required reason (BR09, BR12) |
| POST | /:id/toggle-featured | Bearer+Admin | Pin/unpin approved idea (BR10, BR11) |
| POST | /:id/archive | Bearer+Admin | Archive idea, remove from feed (BR15) |
| POST | /:id/unpublish | Bearer+Admin | Unpublish approved → pending |

### Votes (`/api/votes`)
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | /:ideaId | Bearer | Vote (one per user, BR06; archived blocked, BR15) |
| DELETE | /:ideaId | Bearer | Withdraw vote (BR07) |
| GET | /:ideaId/me | Bearer | Check if current user has voted |

### Comments (`/api/comments`)
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /:ideaId | — | List comments (public for approved ideas) |
| POST | /:ideaId | Bearer | Post comment (BR05; archived blocked, BR15) |
| PUT | /:id | Bearer | Edit own comment (BR08) |
| DELETE | /:id | Bearer | Delete own comment (BR08) |

---

## 5. Business Rules Enforcement

All 15 business rules from Section 14 of the spec are enforced **server-side**:

| ID | Rule | Where Enforced |
|----|------|----------------|
| BR01 | Unique email + username | `auth.js` register — duplicate check before insert |
| BR02 | Registration always creates member | `auth.js` register — role hardcoded to 'member' |
| BR03 | New ideas start pending | `ideas.js` POST — status='pending' on insert |
| BR04 | Only approved ideas public | `ideas.js` GET / — WHERE status='approved' |
| BR05 | Auth required for submit/vote/comment | `requireAuth` middleware on all write routes |
| BR06 | One vote per user per idea | `votes.js` POST — duplicate check + UNIQUE constraint |
| BR07 | Members can withdraw votes | `votes.js` DELETE |
| BR08 | Own content only; admin moderates | `ideas.js`, `comments.js` — ownership check |
| BR09 | Only admin approves/rejects | `requireAdmin` middleware |
| BR10 | Only approved can be featured | `ideas.js` toggle-featured — status check |
| BR11 | Featured appears first | `ideas.js` GET / — ORDER BY is_featured DESC |
| BR12 | Rejection requires reason | `ideas.js` reject — 400 if no reason |
| BR13 | Rejected can be edited/resubmitted | `ideas.js` PUT — rejected→pending |
| BR14 | Editing published returns to pending | `ideas.js` PUT — approved→pending, unpin |
| BR15 | Archived can't receive votes/comments | `votes.js`, `comments.js` — status check |

---

## 6. Frontend Pages

### UI Design (ideahub.cz-inspired)
The UI was redesigned to match the visual style of [ideahub.cz](https://ideahub.cz/en/home/):
- **Navbar** — sticky white bar with the circular logo image + "Idea**Hub**" wordmark (blue accent), clean text links, CTA buttons
- **Hero section** (Feed) — dark navy gradient with animated radial glow, uppercase badge, large bold heading with gradient-highlighted word, subtitle, two CTA buttons
- **Sections** — small uppercase blue label + large bold title pattern
- **Idea cards** — white cards with subtle shadow, hover lift, category/featured badges, author avatar, vote/comment stats
- **Auth pages** — centered card with logo on light background
- **Footer** — dark navy multi-column footer (brand, quick links, department info) + copyright bar
- **Responsive** — breakpoints at 900px and 600px

### Public Feed (`/`)
- Hero section with badge, heading, subtitle, and CTA buttons
- Lists all approved ideas in a card grid with title, description excerpt, category badge, author, date
- Featured ideas highlighted with a ★ badge, sorted first
- Search box (title + description), category filter dropdown, sort toggle (recent/popularity)
- Vote and comment counts shown on each card

### Idea Details (`/ideas/:id`)
- Full title, description, author, publication date
- Vote button (toggles vote/withdraw, shows current count)
- Comment form (authenticated users only)
- Flat comment list with author avatar, name, timestamp

### Login (`/login`)
- Username/email + password form
- Error display for invalid credentials

### Sign Up (`/signup`)
- Full name, username, email, password
- Validation: username 3-30 chars, email format, password ≥ 6 chars
- Error display for duplicate username/email

### Profile (`/profile`)
- Shows current user info (username, role, join date)
- Editable: full name, biography, avatar URL
- Save button with success/error feedback

### My Ideas (`/my-ideas`)
- Lists all own ideas with status badges (pending/approved/rejected/archived)
- Rejected ideas show the rejection reason in a red box
- Edit button for pending/rejected ideas (inline form)
- Withdraw button for any own idea
- "New Idea" button linking to Propose page

### Propose Idea (`/propose`)
- Title, description, category form
- Info banner explaining the review process
- Redirects to My Ideas on success

### Admin Dashboard (`/admin`)
- **Pending Review section:** lists all pending ideas with Approve / Reject buttons
  - Reject requires typing a reason in an inline input
- **Published Ideas section:** lists all approved ideas with Pin/Unpin, Unpublish, Archive buttons
- Admin-only access (redirects if not admin)

---

## 7. Non-Functional Requirements

| Requirement | How Met |
|-------------|---------|
| Usability | Clean card-based UI, clear navigation, status badges |
| Responsiveness | CSS media queries at 640px; flexbox layout |
| Security | bcrypt password hashing; JWT auth; server-side permission checks on every route |
| Reliability | SQLite file persists across restarts; WAL mode |
| Data integrity | UNIQUE constraints, FK with ON DELETE CASCADE, CHECK constraints |
| Maintainability | Modular routes, clear naming, consistent patterns |
| Performance | Single-file SQLite; indexed queries; no N+1 in feed (counts batched) |
| Error handling | JSON error responses with messages; frontend displays errors inline |

---

## 8. How to Run

### Prerequisites
- Node.js 18+
- npm

### Setup
```bash
# From project root
npm install              # installs root deps (concurrently)
npm run install:all      # installs server + client deps

# Seed the owner account (one-time)
npm run seed
```

### Development
```bash
npm run dev
# Server: http://localhost:3000
# Client: http://localhost:5173 (proxies /api to :3000)
```

### Production
```bash
# Build client
cd client && npm run build

# Start server
cd server && npm start
```

### Default Accounts
| Username | Password | Role |
|----------|----------|------|
| owner | owner1234 | admin |

---

## 9. Acceptance Criteria Verification

All 10 acceptance criteria from Section 17 of the spec were tested:

| # | Scenario | Result |
|---|----------|--------|
| 1 | Visitor signs up and logs in | ✅ Member features available after registration |
| 2 | Member submits an idea | ✅ My Ideas shows proposal as pending |
| 3 | Visitor searches for a pending idea | ✅ Pending ideas not visible in public feed |
| 4 | Admin approves an idea | ✅ Idea appears on public feed |
| 5 | Admin rejects an idea | ✅ Author sees rejection reason in My Ideas |
| 6 | Admin pins an approved idea | ✅ Idea appears at top of feed with ★ badge |
| 7 | Member attempts duplicate voting | ✅ 409 error; at most one vote per idea |
| 8 | Member posts a comment | ✅ Comment appears on published idea |
| 9 | Member attempts an admin action | ✅ 403 Access denied |
| 10 | Admin archives an idea | ✅ Idea disappears from public feed |

---

## 10. Files Created (Complete List)

| File | Purpose |
|------|---------|
| `package.json` | Root workspace config |
| `.gitignore` | Excludes node_modules, dist, data |
| `server/package.json` | Server dependencies |
| `server/src/index.js` | Express app, route mounting, startup |
| `server/src/db.js` | sql.js init, schema creation, query helpers |
| `server/src/seed.js` | Owner account seeding |
| `server/src/middleware/auth.js` | JWT sign/verify, requireAuth, requireAdmin |
| `server/src/routes/auth.js` | Register, login, me |
| `server/src/routes/profile.js` | Profile update |
| `server/src/routes/ideas.js` | Idea CRUD + all admin actions |
| `server/src/routes/votes.js` | Vote, withdraw, check |
| `server/src/routes/comments.js` | Comment CRUD + moderation |
| `client/package.json` | Client dependencies |
| `client/vite.config.js` | Vite config + API proxy |
| `client/index.html` | HTML entry point |
| `client/src/main.jsx` | React root, router, auth provider |
| `client/src/App.jsx` | Route definitions |
| `client/src/api.js` | Fetch wrapper |
| `client/src/styles.css` | All styles |
| `client/src/context/AuthContext.jsx` | Auth state management |
| `client/src/components/Layout.jsx` | Navbar + footer layout |
| `client/src/pages/Feed.jsx` | Public feed page |
| `client/src/pages/IdeaDetails.jsx` | Idea detail + comments |
| `client/src/pages/Login.jsx` | Login page |
| `client/src/pages/SignUp.jsx` | Registration page |
| `client/src/pages/Profile.jsx` | Profile management |
| `client/src/pages/MyIdeas.jsx` | Personal idea tracking |
| `client/src/pages/ProposeIdea.jsx` | Idea submission form |
| `client/src/pages/AdminDashboard.jsx` | Admin review dashboard |
