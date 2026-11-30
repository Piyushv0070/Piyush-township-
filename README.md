# 🏛️ 2D-Map-to-3D AI Real Estate Plot Visualization Platform
### Production-Ready Backend API & Real-Time Engine + Interactive 3D WebGL Masterplan

A production-grade, multi-site real estate platform that converts static 2D cadastral / township layout maps into interactive, photorealistic **3D WebGL masterplans** with **real-time Socket.io inventory sync**, **room-by-room 3D architectural villa cutaways**, **conversational AI plot advisory**, and automated **Meta WhatsApp Cloud API notifications & webhooks**.

---

## 🌟 Key Highlights & Architecture

- **Interactive 3D Township Masterplan (Three.js):**
  - Extrudes 2D polygon coordinates into 3D plots with realistic grass terrain, roads, central lakes, and landscaped parks.
  - Live color-coded inventory statuses: **Emerald Green** (`AVAILABLE`), **Warm Amber** (`RESERVED`), **Crimson Red** (`SOLD`).
  - Raycasting hover & click inspection with smooth camera fly-to/tweening directly to plot centers.
  - Floating 3D plot tags and True North compass indicator.
- **3D Cutaway Architectural Villa Visualizer:**
  - When clicking any plot, inspect its matched `HousePlanTemplate` (e.g., 3BHK Duplex Villa 30x50, 4BHK Presidential Villa 40x60, 2BHK Compact Villa 25x40).
  - Ground Floor & First Floor switcher with 3D cutaway walls, room zoning, dimensions, furniture representations, and Vastu compliance indicators.
- **AI Plot Advisor (Conversational Concierge):**
  - Natural-language query parser (e.g., *"Show East-facing corner plots under ₹75 Lakhs"* or *"Best Vastu plots with morning sunlight"*).
  - Matches plots from PostgreSQL, responds conversationally, and **dynamically pulses matching plots in neon cyan in the 3D scene**!
- **Meta WhatsApp Cloud API Automation & Webhooks:**
  - Automated outbound VIP booking passes with buyer name, plot number, dimensions, total investment, brochure PDF, and Google Maps pin.
  - Real-time webhook delivery tracking (`SENT` ➔ `DELIVERED` ➔ `READ`).
  - Interactive quick-reply buttons (*"Confirm Visit"*, *"Reschedule"*, *"Request Callback"*) that update CRM lead status automatically.
- **Developer Admin & Sales Agent Portal:**
  - Live plot status manager: 1-click status update that broadcasts instantly over **Socket.io** to all open 3D viewer tabs.
  - 2D-to-3D Plot Calibrator: interactive polygon editor with real-time sq.ft., Gaj, and price computation.
  - CRM Leads table with status pipeline, WhatsApp triggers, and CSV export.

---

## 🏗️ Tech Stack

| Layer | Technologies |
|---|---|
| **Backend API** | Node.js, Express, TypeScript (ES2022) |
| **Database & ORM** | PostgreSQL, Prisma ORM 5.x (with UUIDs, Json polygons, relations, indexes) |
| **Real-Time WebSockets**| Socket.io (room-based township sync) |
| **Validation & Auth** | Zod schemas, JWT (`accessToken` + `refreshToken`), bcryptjs |
| **3D Frontend** | React 18, TypeScript, Three.js (WebGL), Tailwind CSS, Lucide Icons |
| **Messaging & Storage** | Meta WhatsApp Business Cloud API, Webhooks, Multer (local/Cloudinary/S3) |

---

## 🚀 Quickstart Guide

### 1. Prerequisites
- **Node.js** v18+ or v20+ / v24+
- **PostgreSQL** database (or Docker)

### 2. Run with Docker (Instant PostgreSQL)
```bash
# Start PostgreSQL container on port 5432
cd backend
docker compose up -d
```

### 3. Setup Backend & Seed Database
```bash
cd backend

# Copy environment variables
cp .env.example .env

# Generate Prisma Client & push schema to PostgreSQL
npm run prisma:generate
npm run prisma:push

# Seed Organization, 2 Townships (24 plots each), 3 House Plans, and Leads
npm run prisma:seed
```

### 4. Start the Application

You can start both Backend and Frontend independently or together:

#### Option A: Run Backend + Built Frontend on Port 5000
```bash
# From root directory:
npm run build
npm start
# Visit http://localhost:5000
```

#### Option B: Run in Concurrent Development Mode
```bash
# Terminal 1 - Backend API & WebSockets (Port 5000)
cd backend
npm run dev

# Terminal 2 - Frontend Vite HMR (Port 5173)
cd frontend
npm run dev
# Visit http://localhost:5173
```

---

## 📚 REST API Reference

### 1. Authentication (`/api/auth`)
- `POST /api/auth/login` — Login with email & password (`admin@aurainfra.com` / `Password@123`).
- `POST /api/auth/register` — Register a new admin or sales agent.
- `POST /api/auth/refresh` — Issue a new `accessToken` using a valid `refreshToken`.
- `GET /api/auth/me` — Get profile of authenticated user.

### 2. Public Buyer Endpoints (`/api/public`)
- `GET /api/public/sites` — List all published townships.
- `GET /api/public/sites/:slug` — Full 3D township configuration, map bounds, all plots, pricing in ₹ Lakhs/Cr, status counts, and linked villa layouts.
- `POST /api/public/sites/:slug/ai-advisor` — Natural language NLP query. Returns conversational reply + `matchedPlotIds` for 3D glow.
- `POST /api/public/leads/book-visit` — Book VIP site visit with Indian mobile validation (+91) & instant WhatsApp dispatch.

### 3. Site & 2D-to-3D Plot Management (`/api/sites` & `/api/plots`)
- `POST /api/sites/upload-map` — Upload layout image (`PNG`, `JPG`, `WebP`, `SVG`), returns dimensions and auto-detected draft polygons.
- `POST /api/sites` — Create new township record.
- `GET /api/sites` — List organization sites with inventory stats.
- `POST /api/sites/:siteId/plots/bulk` — Bulk save/calibrate plot polygons; computes sq.ft., Gaj, price, and auto-matches house templates.
- `PATCH /api/plots/:plotId/status` — Update plot status (`AVAILABLE`, `RESERVED`, `SOLD`) and emit `plot:statusUpdated` Socket.io event.

### 4. Leads & CRM (`/api/leads`)
- `GET /api/leads` — Filter leads by site, pipeline status, and search query.
- `PATCH /api/leads/:leadId/status` — Update pipeline status (`NEW`, `CONTACTED`, `SITE_VISITED`, `BOOKED`, `LOST`).
- `POST /api/leads/:leadId/send-whatsapp` — Trigger automated WhatsApp notification with brochure.
- `GET /api/leads/export` — Export leads into CSV format.

### 5. Meta WhatsApp Webhooks (`/api/webhooks/whatsapp`)
- `GET /api/webhooks/whatsapp` — Verification handshake with Meta (`hub.mode`, `hub.verify_token`, `hub.challenge`).
- `POST /api/webhooks/whatsapp` — Inbound event receiver for delivery receipts (`DELIVERED`, `READ`) and quick-reply button clicks.

---

## 📡 Real-Time Socket.io Events

```
Client connects:
  socket.emit('joinSite', { siteId: '...' })

Server broadcasts:
  'plot:statusUpdated' -> { siteId, plotId, plotNumber, status, updatedAt }
  'lead:newVisitBooked' -> { siteId, leadId, buyerName, preferredVisitDate, preferredTimeSlot }
```

---

## 🔑 Default Seeded Accounts

| Role | Email | Password |
|---|---|---|
| **Developer Admin** | `admin@aurainfra.com` | `Password@123` |
| **Sales Agent** | `sales@aurainfra.com` | `Password@123` |

---

## 📂 Project Structure

```
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma        # PostgreSQL Prisma Schema
│   │   └── seed.ts              # Seeder (2 townships, 48 plots, 3 villa templates, leads)
│   ├── src/
│   │   ├── config/              # Typed environment variables
│   │   ├── controllers/         # Express controllers (auth, site, plot, public, lead, webhook)
│   │   ├── middleware/          # JWT auth, RBAC, error handler, Multer file upload
│   │   ├── routes/              # Modular Express routers
│   │   ├── services/            # Prisma, Socket.io, WhatsApp Cloud API, AI Advisor, Storage
│   │   ├── utils/               # Currency (₹ Lakhs/Cr), Geo centroid & Shoelace polygon area
│   │   ├── validators/          # Zod request validation schemas
│   │   └── index.ts             # Server entry point & static frontend serving
│   ├── docker-compose.yml       # 1-command PostgreSQL container
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Masterplan3DViewer.tsx   # Three.js 3D WebGL township viewer
│   │   │   ├── VillaCutaway3DViewer.tsx # 3D Cutaway architectural villa floor visualizer
│   │   │   ├── AIAdvisorDrawer.tsx      # Conversational AI plot advisor with 3D highlight
│   │   │   ├── PlotDetailModal.tsx      # Detailed plot inspection drawer
│   │   │   ├── SiteVisitBookingModal.tsx# VIP visit booking + WhatsApp phone mockup
│   │   │   ├── AdminPortal.tsx          # Real-time inventory manager & calibrator
│   │   │   └── Navbar.tsx               # Header, township switcher & mode toggle
│   │   ├── services/                    # REST API client & Socket.io connector
│   │   ├── types.ts                     # TypeScript shared interfaces
│   │   ├── App.tsx                      # Root orchestration component
│   │   └── main.tsx
│   ├── package.json
│   └── vite.config.ts
└── README.md
```
