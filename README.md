# Rent & Flatmate Finder

A full-stack MERN application where owners list rooms and tenants create profiles describing
what they're looking for. An LLM-powered compatibility engine scores and ranks matches, a
real-time WebSocket chat opens up once interest is mutually accepted, and email notifications
keep both sides informed at key moments.

Tech stack: **MongoDB, Express, React (Vite), Node.js**, **Socket.IO** for real-time chat,
**Nodemailer** for email, and any **OpenAI-compatible LLM API** for compatibility scoring
(with an automatic rule-based fallback).

---

## 1. Project Structure

```
rent-flatmate-finder/
├── backend/
│   ├── config/db.js                 # MongoDB connection
│   ├── models/                      # Mongoose schemas
│   ├── controllers/                 # Route handlers / business logic
│   ├── routes/                      # Express routers
│   ├── middleware/                  # auth, role guard, file upload
│   ├── services/                    # llmService, compatibilityService, emailService
│   ├── sockets/chatSocket.js        # Socket.IO real-time chat handler
│   ├── utils/                       # JWT helper, admin seed script
│   ├── server.js                    # App entry point
│   └── .env.example
└── frontend/
    ├── src/
    │   ├── api/axios.js             # Axios instance w/ JWT interceptor
    │   ├── context/                 # AuthContext, SocketContext
    │   ├── components/              # Navbar, ListingCard, CompatibilityBadge, PrivateRoute
    │   ├── pages/                   # Login, Register, Listings, ListingDetail, Dashboards, Chat, Admin
    │   └── styles/index.css
    └── vite.config.js               # Dev proxy to backend (API, uploads, sockets)
```

---

## 2. Setup Guide

### Prerequisites
- Node.js 18+
- MongoDB (local install or a free MongoDB Atlas cluster)
- (Optional) An LLM API key from any OpenAI-compatible provider, for real AI scoring
- (Optional) SMTP credentials (e.g. a Gmail App Password) for real email delivery

### Backend

```bash
cd backend
cp .env.example .env
# edit .env with your MongoDB URI, JWT secret, LLM key, and SMTP credentials
npm install
npm run seed:admin      # creates admin@rentfinder.com / admin123
npm run dev             # starts on http://localhost:5000
```

### Frontend

```bash
cd frontend
npm install
npm run dev              # starts on http://localhost:5173, proxies /api and /socket.io to :5000
```

Open `http://localhost:5173`, register as a **tenant** or **owner**, and start using the app.
Log in as `admin@rentfinder.com` / `admin123` for the admin dashboard.

### Running Without an LLM Key or SMTP Credentials

The app is fully functional out of the box:
- If `LLM_API_KEY` is missing or the LLM call fails for any reason, compatibility scoring
  **automatically falls back to a deterministic rule-based scorer** (see Section 5).
- If SMTP credentials are missing, emails are **logged to the backend console** instead of
  failing the request, so the whole flow (including the "high score" and "decision" emails)
  can still be tested end-to-end.

---

## 3. Environment Variables (`.env.example`)

```
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173

MONGO_URI=mongodb://127.0.0.1:27017/rent_flatmate_finder

JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=7d

LLM_PROVIDER=openai
LLM_API_URL=https://api.openai.com/v1/chat/completions
LLM_API_KEY=your_llm_api_key_here
LLM_MODEL=gpt-4o-mini

EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password
EMAIL_FROM="Rent & Flatmate Finder <no-reply@rentfinder.com>"

HIGH_SCORE_THRESHOLD=80
```

---

## 4. Database Schema

**User**
| Field | Type | Notes |
|---|---|---|
| name, email, password | String | password bcrypt-hashed |
| role | enum | `tenant` \| `owner` \| `admin` |
| phone | String | |
| isActive | Boolean | admin can deactivate |

**Listing**
| Field | Type | Notes |
|---|---|---|
| owner | ObjectId → User | |
| title, location, description | String | |
| rent | Number | |
| availableFrom | Date | |
| roomType | enum | single, shared, 1bhk, 2bhk, studio |
| furnishingStatus | enum | furnished, semi-furnished, unfurnished |
| photos | [String] | uploaded file URLs |
| isFilled | Boolean | hides listing from search when true |

**TenantProfile**
| Field | Type | Notes |
|---|---|---|
| tenant | ObjectId → User | unique, 1-to-1 |
| preferredLocation | String | |
| budgetMin, budgetMax | Number | |
| moveInDate | Date | |
| preferredRoomType | enum | includes `any` |
| lifestyleNotes | String | optional, fed to LLM for context |

**Interest** (the tenant–listing match record; score is cached here)
| Field | Type | Notes |
|---|---|---|
| tenant, listing, owner | ObjectId | unique index on (tenant, listing) |
| compatibilityScore | Number 0–100 | computed once, stored |
| compatibilityExplanation | String | LLM or rule-based reasoning |
| scoreSource | enum | `llm` \| `rule-based` \| `pending` |
| status | enum | `pending` \| `accepted` \| `declined` |
| highScoreNotificationSent, decisionNotificationSent | Boolean | idempotency flags |

**Message**
| Field | Type | Notes |
|---|---|---|
| interest | ObjectId → Interest | chat is scoped to an accepted Interest |
| sender | ObjectId → User | |
| text | String | |
| readAt | Date | |

---

## 5. LLM Integration & Prompt

**Prompt used** (`services/llmService.js`), exactly per spec:

> "Given this room listing: `<listing JSON>` and this tenant profile: `<profile JSON>`,
> compute a compatibility score from 0 to 100 based on budget and location match.
> Return JSON: `{ score: number, explanation: string }`"

**Example input:**
```json
// listing
{ "title": "Cozy 1BHK near Hitech City", "location": "Hitech City, Hyderabad", "rent": 15000,
  "roomType": "1bhk", "furnishingStatus": "semi-furnished" }

// tenant profile
{ "preferredLocation": "Hitech City", "budgetMin": 12000, "budgetMax": 16000,
  "preferredRoomType": "1bhk", "lifestyleNotes": "non-smoker, works from home" }
```

**Example LLM output:**
```json
{ "score": 92, "explanation": "Rent is well within budget and the location is an exact match; room type also matches the tenant's preference." }
```

**Storage:** the score + explanation are written once onto the `Interest` document when a
tenant expresses interest (`interestController.expressInterest`), so it is **never recomputed
on subsequent page loads** — only re-read from the DB. The `/api/listings` browse endpoint
computes a *preview* score on the fly for ranking (since no Interest exists yet at browse time),
but the moment a tenant clicks "Express Interest," that score is persisted and becomes the
permanent record of that decision.

**Fallback:** `services/compatibilityService.js` wraps the LLM call in a try/catch. On any
failure (missing key, network error, timeout, malformed JSON, out-of-range score), it falls
back to `ruleBasedScore()`, a deterministic function that scores budget fit (up to 60 pts) and
location match (up to 40 pts), with a small room-type bonus. `scoreSource` on the Interest
records which path was used, and the reason is surfaced to the user in the compatibility badge
("AI-scored" vs "Rule-based estimate").

---

## 6. API Documentation

Base URL: `/api`. Protected routes require `Authorization: Bearer <token>`.

### Auth
| Method | Route | Access | Description |
|---|---|---|---|
| POST | `/auth/register` | Public | `{ name, email, password, role, phone }` → `{ token, user }` |
| POST | `/auth/login` | Public | `{ email, password }` → `{ token, user }` |
| GET | `/auth/me` | Auth | current user |

### Listings
| Method | Route | Access | Description |
|---|---|---|---|
| POST | `/listings` | Owner | create listing |
| POST | `/listings/upload-photos` | Owner | multipart upload, returns `{ urls }` |
| GET | `/listings` | Public/Tenant | filters: `location, minRent, maxRent, roomType`; ranked by compatibility if tenant profile exists |
| GET | `/listings/mine` | Owner | owner's own listings |
| GET | `/listings/:id` | Public | listing details |
| PUT | `/listings/:id` | Owner | update own listing |
| PATCH | `/listings/:id/mark-filled` | Owner | hides from search |
| DELETE | `/listings/:id` | Owner/Admin | delete |

### Tenant Profile
| Method | Route | Access | Description |
|---|---|---|---|
| POST | `/profile` | Tenant | create/update (upsert) |
| GET | `/profile/me` | Tenant | fetch own profile |

### Interests
| Method | Route | Access | Description |
|---|---|---|---|
| POST | `/interests` | Tenant | `{ listingId }`; computes + stores score, emails owner if score > threshold |
| GET | `/interests/sent` | Tenant | interests the tenant has sent |
| GET | `/interests/received` | Owner | interests received, sorted by score |
| GET | `/interests/:id` | Participant | fetch one (used to gate chat) |
| PATCH | `/interests/:id/decision` | Owner | `{ decision: "accepted"|"declined" }`; emails tenant |

### Chat
| Method | Route | Access | Description |
|---|---|---|---|
| GET | `/chat/conversations` | Auth | accepted interests for the logged-in user |
| GET | `/chat/:interestId/messages` | Participant | message history (only if interest is accepted) |

**WebSocket events** (`/socket.io`, JWT passed via `socket.handshake.auth.token`):
- `join_conversation` `{ interestId }` → ack `{ success }` or `{ error }`
- `send_message` `{ interestId, text }` → persists to DB, broadcasts `receive_message` to the room
- `receive_message` (server → client): the persisted, populated message
- `typing` `{ interestId }` → broadcasts `user_typing`

### Admin
| Method | Route | Description |
|---|---|---|
| GET | `/admin/users` | list all users |
| PATCH | `/admin/users/:id/toggle-active` | activate/deactivate a user |
| GET | `/admin/listings` | list all listings |
| DELETE | `/admin/listings/:id` | remove a listing |
| GET | `/admin/activity` | platform stats + recent interest activity |

---

## 7. Notification Flow

1. Tenant expresses interest → score computed & stored → **if score > `HIGH_SCORE_THRESHOLD`
   (default 80)**, owner receives an email with the tenant's name, listing, score, and explanation.
2. Owner accepts/declines → tenant receives an email with the decision. On acceptance, the
   `Interest.status` flips to `accepted`, which unlocks the chat room for both parties.

---

## 8. Default Admin Login
After running `npm run seed:admin`:
- Email: `admin@rentfinder.com`
- Password: `admin123`

**Change this password immediately in any real deployment.**

---

## 9. Deployment Notes
- Backend: deploy to Render/Railway; set all `.env` vars in the platform's dashboard; ensure
  the MongoDB URI points to an Atlas cluster (whitelist `0.0.0.0/0` or the platform's IPs).
- Frontend: deploy to Vercel/Netlify; set `VITE`-time env or update the axios baseURL / socket
  URL to point at the deployed backend's HTTPS URL (sockets need `wss://`).
- CORS: set `CLIENT_URL` on the backend to the deployed frontend origin.
