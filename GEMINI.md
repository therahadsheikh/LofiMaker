# LofiMaker SaaS - Architecture & Tech Stack

## 1. System Overview
LofiMaker is a SaaS platform that automates the conversion of YouTube videos into lofi-style music videos. It features a Next.js frontend, a Node.js/Express backend, and a job queue system for media processing.

## 2. Tech Stack

### Frontend
- **Framework**: Next.js 14 (App Router)
- **Styling**: Tailwind CSS (Dark Mode Support)
- **State Management**: React Context / Hooks / Zustand
- **Data Fetching**: Axios
- **Icons**: Lucide React

### Backend
- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: SQLite (Dev) / PostgreSQL (Prod)
- **ORM**: Prisma
- **Queue**: BullMQ + Redis
- **Media Processing**: FFmpeg, yt-dlp
- **Authentication**: Custom JWT (Access/Refresh Tokens)
- **Validation**: Zod

## 3. Database Schema (Prisma)

```prisma
model User {
  id                     String    @id @default(uuid())
  email                  String    @unique
  password               String
  isVerified             Boolean   @default(false)
  emailVerified          Boolean   @default(false)
  role                   String    @default("FREE_USER")
  isLifetime             Boolean   @default(false)
  subscriptionExpiresAt  DateTime?
  discountCode           String?
  youtubeToken           String?
  createdAt              DateTime  @default(now())
  jobs                   Job[]
  batches                Batch[]
  notifications          MarketingPopup[] @relation("UserPopups")
}

model Job {
  id            String    @id @default(uuid())
  userId        String
  youtubeUrl    String
  title         String
  description   String?
  imageUrl      String?
  status        String    @default("PENDING")
  progress      Int       @default(0)
  autoUpload    Boolean   @default(false)
  outputUrl     String?
  batchId       String?
  errorMessage  String?
}

model Batch {
  id          String   @id @default(uuid())
  userId      String
  sourceUrl   String
  sourceType  String
  totalTracks Int      @default(0)
  status      String   @default("PENDING")
}

model MarketingPopup {
  id        String   @id @default(uuid())
  title     String
  message   String
  isActive  Boolean  @default(true)
  targetAll Boolean  @default(false)
  userId    String?
}
```

## 4. API Endpoints

### Auth
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `DELETE /api/auth/delete-account` (GDPR)

### Jobs & Batches
- `POST /api/jobs` (Single Job)
- `GET /api/jobs/metadata` (yt-dlp metadata)
- `GET /api/jobs/preview` (15s Audio Preview)
- `POST /api/batches` (Playlist Processing)

### Admin & Marketing
- `GET /api/admin/users` (List all users)
- `PATCH /api/admin/users/:id/subscription` (Update sub/lifetime)
- `POST /api/marketing/popups` (Create banner)
- `GET /api/marketing/my-popups` (User banners)

## 5. Directory Structure
```
/
├── frontend/         # Next.js Application
├── backend/          # Express API & Workers
│   ├── src/
│   │   ├── controllers/
│   │   ├── services/
│   │   │   ├── queue.service.ts
│   │   │   ├── ffmpeg.service.ts
│   │   │   ├── cleanup.service.ts
│   │   │   └── youtube.service.ts
│   │   └── index.ts
└── GEMINI.md
```