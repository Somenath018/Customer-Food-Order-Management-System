# Foodie — Full-Stack Food Order & Delivery Management System

A full-stack food ordering and delivery management web application built with React, Vite, Express.js, Socket.IO, and Leaflet.

---

## Important Runtime & Persistence Notes

- **In-Memory Demo Datastore**: The backend currently stores users, restaurants, menu items, orders, simulated payments, and delivery states in memory ([store.js](backend/src/data/store.js)) seeded from [seedData.js](backend/src/config/seedData.js). **All runtime changes reset whenever the backend server restarts.**
- **Reference SQL Schema**: [schema.sql](backend/src/config/schema.sql) is a non-destructive reference PostgreSQL schema (`CREATE TABLE IF NOT EXISTS`) for future database integration; it is not executed automatically at runtime.
- **Simulated Payments**: Card, UPI, Net Banking, and COD checkout flows are **simulations only** (`is_simulation: true`). No real payment gateway is connected and no real money is charged.

---

## Architecture & Quick Start

```
   ┌────────────────────────────────────────────────────────┐
   │             CENTRAL BACKEND (Port 5050)                │
   │  Express.js • JWT Auth & Rate Limiting • Socket.IO     │
   │  In-Memory Store • Server-Side Pricing & Order State   │
   └───────────────────────────▲────────────────────────────┘
                               │
                ┌──────────────┴───────────────┐
                │     FOODIE MAIN WEB APP      │
                │         (Port 5173)          │
                │  • Customer Storefront       │
                │  • Restaurant Partner Portal │
                │  • Delivery Partner Fleet    │
                │  • Platform Admin Console    │
                └──────────────────────────────┘
```

### 1. Configure Environment Variables

Copy the example env files before running in a new environment:

- Backend: copy `backend/.env.example` to `backend/.env`
  - `PORT`: Backend HTTP port (default `5050`)
  - `NODE_ENV`: `development` or `production`
  - `JWT_SECRET`: **Required in production** (minimum 32 random characters; server refuses to start in production if missing or using a placeholder)
  - `CLIENT_URL` / `CORS_ORIGINS`: Allowed frontend origin(s) for HTTP CORS and Socket.IO (comma-separated in production)
  - `ENABLE_DEMO_AUTH`: Set to `true` only in local development to enable `/api/auth/demo-users` and dev demo tokens (disabled in `production`)
- Frontend: copy `frontend/.env.example` to `frontend/.env`
  - `VITE_API_BASE_URL`: Backend API base URL (default `/api` for local Vite proxy; e.g. `https://api.yourdomain.com/api` in production)
  - `VITE_SOCKET_URL`: Backend Socket.IO origin (empty uses `window.location.origin` through Vite proxy in dev; set backend origin in production)
  - `VITE_ENABLE_DEMO_MODE`: `true` in local dev to show demo convenience controls, `false` in production

### 2. Install & Run Locally

```bash
# Start Backend (Port 5050)
npm run start:backend

# In a second terminal, start Frontend (Port 5173)
npm run start:frontend
```

- Frontend: `http://localhost:5173`
- Backend Health: `http://localhost:5050/api/health`

### 3. Run Tests & Production Build

```bash
# Backend API & Security Integration Tests
npm run test:backend

# Category & Multi-user Verification Script
node backend/tests/verify_requirements.js

# Frontend Production Build
npm run build:frontend
```

---

## Authentication, Onboarding & Role Isolation

- **Customer Registration (`POST /api/auth/register`)**: Public registration creates `customer` accounts only (password minimum 8 characters, email validation, sliding-window auth rate limiting).
- **Restaurant Partner Onboarding (`POST /api/auth/register-restaurant`)**: Creates an isolated owner account linked to a brand-new restaurant record (`is_approved: false`, `is_open: false`, empty menu, zero orders). Pending restaurants cannot open or receive orders until approved by a Platform Admin in the Admin Console.
- **Delivery Partner Onboarding (`POST /api/auth/register-driver`)**: Creates an isolated rider user and driver record (`is_approved: false`, `is_online: false`, zero trips/earnings). Pending riders cannot go On Duty or accept deliveries until approved by a Platform Admin.
- **Ownership & Authorization**:
  - Restaurant partners can access and modify only their own restaurant, menu items, and orders.
  - Delivery partners see only available ready dispatches (when approved and On Duty) and their own assigned deliveries/history.
  - Orders validate restaurant approval/open status, menu item ownership/availability, quantities, coupon rules, and prices strictly on the server.
  - Socket.IO connections require a valid JWT and authorize every room join (`customer_*`, `restaurant_*`, `order_*`, `driver_pool`, `admin_room`) and driver GPS ping.

---

## Local Development Demo Accounts

Available only when `NODE_ENV !== 'production'` and `ENABLE_DEMO_AUTH=true` (password for seeded accounts: `password123`):

| Role | Name | Email |
| :--- | :--- | :--- |
| **Customer** | Sarah Jenkins | `customer@foodsystem.com` |
| **Restaurant Partner** | Chef Marco Rossi | `restaurant@foodsystem.com` |
| **Delivery Partner** | Arjun Kumar | `driver@foodsystem.com` |
| **Platform Admin** | Eleanor Vance | `admin@foodsystem.com` |

---

## Deployment Checklist

1. Set `NODE_ENV=production`, a strong random `JWT_SECRET` (32+ chars), `ENABLE_DEMO_AUTH=false`, and exact `CORS_ORIGINS` on the backend.
2. Build the frontend (`npm run build:frontend`) with `VITE_API_BASE_URL` and `VITE_SOCKET_URL` pointing to your deployed backend and `VITE_ENABLE_DEMO_MODE=false`.
3. Note that without adding a real database driver implementation and real payment provider SDK, restarts will reset in-memory data and payments remain simulated.
