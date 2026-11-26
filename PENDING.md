# PENDING — Developer Notes

This file tracks outstanding items that need developer or infrastructure action before the project is fully production-ready. It is not user-facing.

---

## P1 — MongoDB persistence (critical)

**What is broken:** The server gracefully falls back to `mongodb-memory-server` when it cannot reach a real MongoDB instance. That in-memory database is wiped every time the Node process restarts — all user accounts, saved topologies and trace logs are lost.

**How it works:** `server/config/db.js` attempts to connect to `MONGO_URI` with a 3-second timeout. If the connection fails, it spins up a temporary in-memory database automatically. The rest of the application is unaware of which mode it is running in.

**The fix:** Provide a real MongoDB connection. No code change is needed — only an environment variable.

### Option A — Local MongoDB Community Server

1. Download and install MongoDB Community Server: https://www.mongodb.com/try/download/community
2. The installer registers it as a background service. After installation, verify it is running:
   ```
   mongosh
   ```
   If you see a `>` prompt, MongoDB is live.
3. The `.env` file already has `MONGO_URI=mongodb://127.0.0.1:27017/packetplay`. No changes needed.
4. Restart the app — data now persists across restarts.

### Option B — MongoDB Atlas (cloud)

1. Sign up at https://www.mongodb.com/cloud/atlas and create a free M0 cluster.
2. Under **Database Access**, add a database user.
3. Under **Network Access**, whitelist your server IP (or `0.0.0.0/0` for unrestricted).
4. Click **Connect → Drivers**, copy the SRV connection string.
5. In `.env`, replace `MONGO_URI` with your Atlas string:
   ```
   MONGO_URI=mongodb+srv://user:password@cluster.xxxxx.mongodb.net/packetplay?retryWrites=true&w=majority
   ```
6. Restart the app.

> If Atlas SRV DNS lookup fails on a restricted network, add `MONGO_DNS_SERVERS=1.1.1.1` (or your network's allowed resolver) to `.env`.

---

## P2 — Default admin credentials

A default admin account is seeded automatically on first startup:

- Email: `admin@packetplay.io`
- Password: `Admin1234!`

**Action required:** Change or delete this account immediately after the initial setup on any shared or public environment. The seed runs only when no admin account exists in the database, so it will not re-create a deleted admin.

To delete it via `mongosh`:
```js
use packetplay
db.users.deleteOne({ email: "admin@packetplay.io" })
```

---

## P3 — JWT secret strength

The `.env.example` ships with a placeholder `JWT_SECRET`. The actual `.env` should use a cryptographically random string of at least 32 characters. Generate one with:

```
node -e "console.log(require('crypto').randomBytes(40).toString('hex'))"
```

---

## P4 — Production hardening checklist

The following items are not implemented in the current build and are required before any public deployment:

| Item | Status | Notes |
|------|--------|-------|
| Real MongoDB instance | ❌ Pending | See P1 above |
| Strong `JWT_SECRET` | ❌ Pending | See P3 above |
| HTTPS on API + frontend | ❌ Not configured | Required for JWT cookie security |
| Rotate default admin | ❌ Pending | See P2 above |
| File upload virus scanning | ❌ Not implemented | The import endpoint accepts any JSON file; a malware scanner is not wired in |
| Email verification | ❌ Not implemented | Users are trusted by email address only; no SMTP/verification flow |
| Password reset flow | ❌ Not implemented | No "forgot password" endpoint or email delivery |
| Cloud storage for uploads | ❌ Not implemented | Uploaded files are stored in `server/uploads/` on the local filesystem; use S3/GCS for multi-instance deployments |
| Rate limiting tuning | ⚠️ Basic | Login is rate-limited (20 req / 15 min). Other endpoints have no rate limit. |
| CORS tightening | ⚠️ Dev-permissive | `CLIENT_URL` defaults to `localhost:5173`; restrict to exact production origin |

---

## Already done

The following items from the original plan (`packetplay_plan.html`) are complete and do not require further action:

- [x] Analytics TAGS / LOGS / EVENTS tab content
- [x] ✕ close buttons on analytics panels
- [x] VIEW LOGS inline expand in Hop Details
- [x] Copy button on correlation ID chain
- [x] Waterfall timeline scale dynamic (derived from `totalSpan`)
- [x] Analytics immediate refresh on trace (component remounts on navigation)
- [x] Rate-limit 429 message in auth form
- [x] Debounced library search (300 ms)
- [x] Full Jest + Supertest test suite — 29 tests, all passing (`npm test`)
- [x] Admin UI: `/admin` route, `GET /admin/users`, `PUT /admin/users/:id/role`
- [x] `POST /topologies/import` wired to server (saves to account on upload)
- [x] `GET /lab/export/:id` wired to server (downloads authoritative saved version)
