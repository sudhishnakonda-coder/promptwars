# ReFind AI — AI-Powered Lost & Found Assistant

ReFind AI is a full-stack Lost & Found web application powered by **Google Gemini AI** (`@google/genai`), **React + Tailwind CSS**, **Node.js + Express**, and **PostgreSQL**.

## Features

- **Authentication**: Register, login, logout, and protected dashboard using bcrypt + JWT.
- **Lost & Found Reporting**: Upload or paste (`Ctrl+V`) item photos (JPEG, PNG, WebP up to 5 MB, compressed and stored directly in PostgreSQL `BYTEA`).
- **Gemini AI Image Analysis**: Identifies item name, category, colour, visible characteristics, description, and report suggestions.
- **Automatic AI Matching**: Compares open opposite-type reports using images, visual analysis, descriptions, categories, locations, and dates (0–100 score) and notifies users for matches scoring 70+.
- **Ownership Verification**: AI generates 2–3 secret verification questions from the finder's private item details, evaluates claimant answers without exposing private information, and lets the finder approve or reject.
- **Handover & Recovery Confirmation**: Both finder and claimant confirm recovery to mark items as `recovered`.
- **Report History & Notifications**: View submitted reports, saved AI analyses, claim status, and unread notifications.

## Environment Variables

Copy `.env.example` to `.env` in `refind-ai/` (or configure via Replit Secrets):

```env
PORT=3000
DATABASE_URL=postgresql://user:password@localhost:5432/refind_ai
GEMINI_API_KEY=your_google_gemini_api_key
GEMINI_MODEL=gemini-2.5-flash
JWT_SECRET=your_long_random_jwt_secret
```

## Setup & Run Instructions

### 1. Database Setup

Create a PostgreSQL database (or provision Replit PostgreSQL) and set `DATABASE_URL`.
The backend automatically executes `server/schema.sql` on startup, or you can run it manually:

```bash
psql "$DATABASE_URL" -f server/schema.sql
```

### 2. Install Dependencies

```bash
# Backend
cd server
npm install

# Frontend
cd ../client
npm install
```

### 3. Run in Development

Start the backend server (port 3000):

```bash
cd server
npm run dev
```

Start the frontend Vite dev server (port 5173, proxies `/api` to port 3000):

```bash
cd client
npm run dev
```

### 4. Production Build (Single-Server Deployment)

Build the React frontend and serve it directly from Express:

```bash
cd client
npm run build

cd ../server
npm start
```

