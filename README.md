# PacketPlay — Network Lab

A full-stack browser application for building virtual network topologies, tracing packets hop-by-hop, and exploring how real networks route traffic. Designed as an interactive learning environment for networking and full-stack web development concepts.

---

## What it does

PacketPlay gives you a live canvas where you place PCs, routers and servers, draw connections between them, then fire a virtual packet from any source to any destination. The application finds the route using breadth-first search, animates every hop, and renders a detailed analytics dashboard showing timing, error rates and a full correlation trace — all backed by a real REST API with authentication and a MongoDB database.

---

## Features

| Area | Capability |
|------|-----------|
| **Topology builder** | Drag-and-drop canvas; add PCs, routers and servers; draw links; configure IP addresses |
| **Packet tracer** | BFS pathfinding; hop-by-hop route explanation; delivered / dropped result |
| **Analytics dashboard** | Waterfall timeline, latency/error/throughput sparklines, error breakdown donut, topology minimap |
| **Saved networks** | Full CRUD — save, load, rename, delete; full-text search; pagination |
| **Import / Export** | Upload a JSON topology file or download the current network as JSON |
| **Authentication** | Register and log in; JWT session tokens; bcrypt password hashing; login rate limiting |
| **Admin panel** | View all registered users, topology and trace counts, promote/demote roles |
| **Learning guide** | In-app reference mapping every feature to the underlying web and networking concept |
| **Dark / light theme** | Persistent preference stored in the browser |

---

## System requirements

| Dependency | Minimum version | Notes |
|-----------|----------------|-------|
| **Node.js** | 18 LTS or newer | [nodejs.org](https://nodejs.org) |
| **npm** | 9 or newer | Included with Node.js |
| **MongoDB** | 6 or newer | Community Server **or** a free Atlas cluster — see [Setup](#setup) |
| **Browser** | Chrome 110+, Firefox 115+, Edge 110+, Safari 16+ | JavaScript must be enabled |

---

## Setup

### 1 — Install Node.js

Download and install Node.js 18 LTS from [nodejs.org](https://nodejs.org/en/download). Verify the installation:

```
node --version
npm --version
```

Both commands should print a version number.

---

### 2 — Get a MongoDB database

You need exactly one of the following. **Option A is recommended for first-time setup.**

#### Option A — MongoDB Community Server (local, free)

1. Download **MongoDB Community Server** from [mongodb.com/try/download/community](https://www.mongodb.com/try/download/community).
2. Run the installer and accept the defaults. The installer sets MongoDB up as a background service that starts automatically.
3. That is all. No further configuration is needed — the application connects to `mongodb://127.0.0.1:27017/packetplay` by default.

#### Option B — MongoDB Atlas (cloud, free tier)

1. Create a free account at [mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas).
2. Create a free shared cluster (M0).
3. Under **Database Access**, create a database user with a username and password.
4. Under **Network Access**, add your IP address (or `0.0.0.0/0` for unrestricted access while developing).
5. On the cluster page, click **Connect → Drivers** and copy the connection string. It looks like:
   ```
   mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/packetplay?retryWrites=true&w=majority
   ```
6. Keep this string — you will paste it into the `.env` file in Step 4.

---

### 3 — Install project dependencies

Open a terminal in the project folder and run:

```
npm install
```

This installs all required packages. It may take a minute on the first run.

---

### 4 — Configure environment variables

The project ships with a template called `.env.example`. Copy it to create your own configuration file:

**On Windows:**
```
copy .env.example .env
```

**On Mac / Linux:**
```
cp .env.example .env
```

Open the new `.env` file in any text editor and fill in the values:

```
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/packetplay
JWT_SECRET=replace_this_with_a_long_random_string
CLIENT_URL=http://localhost:5173
NODE_ENV=development
```

| Variable | What to put here |
|----------|-----------------|
| `PORT` | Leave as `5000` unless that port is taken on your machine |
| `MONGO_URI` | Leave as-is for a local MongoDB install. For Atlas, paste your connection string here |
| `JWT_SECRET` | Replace with any long random string — at least 32 characters. Example: `mY5ecr3tK3y_xK9mN2pQ8rL5vW3hJ7cF4bA6yT1uE0dG` |
| `CLIENT_URL` | Leave as `http://localhost:5173` |
| `NODE_ENV` | Leave as `development` |

---

### 5 — Start the application

```
npm run dev
```

This command starts both the API server and the React frontend simultaneously. You will see output like:

```
[0] PacketPlay API running on :5000
[1] VITE v6.x  ready in xxx ms
[1] ➜ Local:  http://localhost:5173/
```

Open your browser and go to **http://localhost:5173**.

---

### 6 — Create your account

The first screen is the login page. Click **Create account**, enter your name, email address, and a password of at least 8 characters, then submit. You will be signed in immediately.

> **Default admin account** — an administrator account is created automatically on first startup:
> - Email: `admin@packetplay.io`
> - Password: `Admin1234!`
>
> Sign in with these credentials to access the Admin panel. Change or remove this account after setup.

---

## How to use PacketPlay

### Building a topology

1. On the **Topology builder** page, use the toolbar to add devices:
   - **Add PC** — adds a workstation node
   - **Add router** — adds a routing node
   - **Add server** — adds a server node
2. Drag nodes to arrange them on the canvas.
3. Click a device to select it. The **Device Inspector** panel on the right lets you rename it and set its IP address.
4. Click **Connect devices**, then click two nodes in sequence to draw a link between them.
5. Click **Save network** to store the topology in your account.

### Tracing a packet

1. In the **Send a Packet** panel, choose a **Source device** and a **Destination device**.
2. Click **▶ Trace packet**.
3. The **Packet Journey** section below the canvas shows every hop the packet takes and explains what each device does.

### Viewing analytics

Click **Analytics** in the left sidebar to open the full analytics dashboard for your most recent trace. The dashboard shows:

- A trace summary with device count, hop count, error count and total duration.
- Error rate, latency and throughput sparkline charts.
- A packet journey waterfall with per-hop timing bars.
- Errors by type (donut chart) and packet loss by network segment (bar chart).
- A topology minimap reflecting your current network.
- Hop details with OVERVIEW, TAGS, LOGS and EVENTS tabs.
- A full correlation ID chain for the trace path.

### Saving and loading networks

- Click **Saved networks** in the sidebar to open your library.
- Use the search bar to filter by name, description or tag.
- Click **Open** on any saved network to load it into the builder.
- Click **Delete** to remove a network permanently.
- Click **+ New network** to start fresh.

### Importing and exporting

- **Export**: click the download icon (⇩) on the canvas toolbar. If the topology is saved, it downloads the authoritative server version. Otherwise it generates the file from the current canvas state.
- **Import**: click the upload icon (⇧) and choose a JSON topology file. The file is uploaded to the server and saved directly to your account.

### Admin panel

The admin panel is accessible from the sidebar when signed in with an administrator account. It shows all registered users, their topology and trace counts, join date, and role. Use the **Make Admin** / **Demote** button to manage roles.

---

## Project structure

```
packetplay/
│
├── server/                      # Express API
│   ├── config/
│   │   └── db.js                # MongoDB connection with in-memory fallback
│   ├── middleware/
│   │   ├── auth.middleware.js   # JWT protect + adminOnly guards
│   │   ├── error.middleware.js  # Centralized error handler
│   │   └── upload.middleware.js # Multer JSON file upload
│   ├── models/
│   │   ├── User.js              # User schema (name, email, password, role)
│   │   ├── Topology.js          # Network topology schema with text index
│   │   └── TraceLog.js          # Packet trace audit log
│   ├── routes/
│   │   ├── auth.routes.js       # POST /register, POST /login, GET /me
│   │   ├── topology.routes.js   # CRUD + search + import
│   │   ├── lab.routes.js        # POST /trace, GET /export/:id
│   │   ├── analytics.routes.js  # GET /analytics (aggregated trace stats)
│   │   └── admin.routes.js      # GET /users, PUT /users/:id/role
│   ├── services/
│   │   └── packet.service.js    # BFS pathfinding + EventEmitter
│   ├── utils/
│   │   ├── token.js             # JWT sign helper
│   │   └── validate.js          # Topology request validator
│   ├── __tests__/               # Jest + Supertest integration tests
│   │   ├── setup.js
│   │   ├── auth.test.js
│   │   ├── topology.test.js
│   │   ├── lab.test.js
│   │   └── analytics.test.js
│   └── index.js                 # Express app entry point
│
├── src/                         # React frontend
│   ├── App.jsx                  # Root component, routing, auth, lab UI
│   ├── Analytics.jsx            # Full analytics dashboard
│   ├── Admin.jsx                # Admin user management panel
│   ├── api.js                   # Axios instance with auth header
│   ├── styles.css               # App-wide styles
│   ├── analytics.css            # Analytics dashboard styles
│   └── theme.css                # Dark / light theme tokens
│
├── .env.example                 # Configuration template
├── .env                         # Your local config (not committed)
├── index.html                   # Vite HTML entry
├── vite.config.js               # Vite + proxy config
├── jest.config.js               # Jest test runner config
└── package.json                 # Scripts and dependencies
```

---

## Available scripts

| Command | What it does |
|---------|-------------|
| `npm run dev` | Starts API (port 5000) and frontend (port 5173) together |
| `npm run server:dev` | Starts only the API with hot-reload |
| `npm run client:dev` | Starts only the React frontend |
| `npm test` | Runs the full Jest + Supertest test suite |
| `npm run build` | Builds the React app to `dist/` for production |
| `npm start` | Starts the API in production mode (no hot-reload) |

---

## API reference

All endpoints are prefixed with `/api`. Protected endpoints require an `Authorization: Bearer <token>` header.

### Authentication

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/auth/register` | — | Create account. Body: `{ name, email, password }` |
| `POST` | `/auth/login` | — | Sign in. Body: `{ email, password }` |
| `GET` | `/auth/me` | ✓ | Return the signed-in user |

### Topologies

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/topologies` | ✓ | List saved topologies. Query: `page`, `limit`, `q` (search) |
| `POST` | `/topologies` | ✓ | Create a topology |
| `GET` | `/topologies/:id` | ✓ | Get one topology |
| `PUT` | `/topologies/:id` | ✓ | Update a topology |
| `DELETE` | `/topologies/:id` | ✓ | Delete a topology |
| `POST` | `/topologies/import` | ✓ | Upload a JSON topology file (multipart/form-data, field: `topology`) |

### Lab

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/lab/trace` | ✓ | Trace a packet. Body: `{ devices, links, source, destination }` |
| `GET` | `/lab/export/:id` | ✓ | Download a saved topology as a JSON file |

### Analytics

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/analytics` | ✓ | Aggregated stats from the signed-in user's trace history |

### Admin

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/admin/users` | ✓ Admin | List all users with topology and trace counts |
| `PUT` | `/admin/users/:id/role` | ✓ Admin | Set a user's role to `admin` or `user` |

### Health

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/health` | — | Returns `{ status: "ok" }` |

---

## Configuration reference

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `PORT` | No | `5000` | Port the API server listens on |
| `MONGO_URI` | Yes | `mongodb://127.0.0.1:27017/packetplay` | Full MongoDB connection string |
| `JWT_SECRET` | Yes | — | Secret used to sign JWT tokens. Must be a long random string |
| `CLIENT_URL` | No | `http://localhost:5173` | Allowed CORS origin |
| `NODE_ENV` | No | `development` | Set to `production` for live deployments |
| `MONGO_DNS_SERVERS` | No | — | Comma-separated DNS resolvers. Set if Atlas SRV lookup fails on a restricted network (e.g. `1.1.1.1`) |

---

## Troubleshooting

**"MongoDB not reachable — starting in-memory server"**
MongoDB is not installed or not running. Data will not be saved between server restarts. Install MongoDB Community Server (see Step 2) or provide an Atlas connection string in `.env`.

**Port already in use**
Change `PORT` in `.env` for the API, or the `server.port` value in `vite.config.js` for the frontend.

**Login returns "Invalid or expired session"**
Your `JWT_SECRET` in `.env` changed after tokens were issued. Sign out and sign back in.

**"Too many login attempts. Wait a minute and try again."**
The login endpoint is rate-limited to 20 attempts per 15 minutes per IP address. Wait and try again.

**"An account with this email already exists."**
That email is already registered. Use the Sign in form instead, or register with a different email.

**Import fails with "Invalid JSON file"**
The uploaded file must be valid JSON with the following shape: `{ "name": "...", "devices": [...], "links": [...] }`.

---

## Production deployment notes

Before serving PacketPlay publicly:

1. Set `NODE_ENV=production` in your environment.
2. Run `npm run build` and serve the `dist/` folder from a static host (Nginx, Vercel, Netlify, etc.).
3. Point the static host to your API URL and configure a reverse proxy if needed.
4. Use a strong, randomly generated `JWT_SECRET`.
5. Use a production MongoDB instance (Atlas M2+ or a self-hosted replica set) — the in-memory fallback is not suitable for production.
6. Configure HTTPS on both the API and static host.
7. Restrict `CLIENT_URL` in `.env` to your exact frontend domain.
8. Review and tighten the CORS policy, file upload limits and rate limiting values in `server/index.js`.
