# LofiMaker

A full-stack SaaS platform that converts YouTube audio and playlists into lofi-style videos with custom artwork. Built with Next.js 14, Express, Prisma, BullMQ, and FFmpeg.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14 (App Router), React 18, Tailwind CSS (Dark Mode), Zustand, Axios, Framer Motion |
| Backend | Express.js, TypeScript, Prisma ORM, BullMQ (Redis), Nodemailer |
| Database | SQLite (development) / PostgreSQL (production) |
| Media | FFmpeg, yt-dlp, Google APIs (YouTube v3) |
| Auth | JWT, bcryptjs, 6-digit email verification (Gmail SMTP) |

---

## Features

- **Authentication** - Register, login, email verification with 6-digit OTP, account deletion (GDPR).
- **Email Verification** - Nodemailer + Gmail SMTP, auto-resend on login if unverified, 10-min code expiry.
- **RBAC (Role-Based Access Control)** - 4 roles with tiered permissions including Super Admin capabilities.
- **Dark Mode** - Full UI support for light and dark themes with persistent user preference.
- **Lofi Video Generation** - YouTube audio extraction + custom image overlay via FFmpeg with automated effects (lowpass, slowed+reverb).
- **Batch Processing** - Support for processing entire YouTube or Spotify playlists into separate lofi videos.
- **Subscription Management** - Admin controls for Monthly, Lifetime, and Discounted subscriptions with automated expiry logic.
- **Marketing System** - Global or targeted banner notifications (popups) for users, plus simulated email marketing.
- **Auto Upload** - Optional auto-upload to user's connected YouTube channel via Google OAuth.
- **Audio Preview** - High-fidelity 15s preview of YouTube audio before creating a job.
- **User Notifications** - Persistent notification system with a bell icon, unread count, and automated triggers for account/affiliate updates.
- **Auto Cleanup** - Temporary processing files are automatically deleted after 48 hours to save storage.

---

## Roles & Permissions

| Role | Dashboard View | Can Manage Users | Can View All Jobs | Subscription Powers |
|------|---------------|-----------------|-------------------|-------------------|
| `SUPER_ADMIN` | Stats + Users + All Jobs | Yes (all roles) | Yes | Lifetime/Discounts/Revoke |
| `ADMIN` | Users + All Jobs | Yes (non-admin) | Yes | Basic Promotion |
| `SUBSCRIBED_USER`| Quick Stats + My Jobs | No | No | Unlimited Usage |
| `FREE_USER` | Usage Counter + My Jobs | No | No | 3 Jobs/month |

---

## API Routes (New & Updated)

### Auth (`/api/auth`)
- `DELETE /delete-account` - Permanently remove user profile and all associated data.

### Jobs & Batches (`/api/jobs` & `/api/batches`)
- `GET /jobs/preview` - Generate a 15s audio snippet for preview.
- `POST /batches` - Process multiple tracks from a playlist.
- `GET /batches/resolve-url` - Metadata extraction for playlists (YT/Spotify).

### Admin & Marketing (`/api/admin` & `/api/marketing`)
- `PATCH /admin/users/:id/subscription` - Admin: Set lifetime status or expiry dates.
- `POST /marketing/popups` - Create a new marketing banner for users.
- `GET /marketing/my-popups` - Retrieve active banners for the logged-in user.
- `POST /marketing/send-email` - Queue bulk marketing emails (simulation).

### Notifications (`/api/notifications`)
- `GET /notifications` - List user's notifications.
- `PATCH /notifications/:id/read` - Mark a specific notification as read.
- `PATCH /notifications/read-all` - Mark all notifications as read.

---

## Legal & Policies
- **[Terms of Service](/terms)** - Usage rights and age requirements (18+).
- **[Refund Policy](/refund-policy)** - No-refund policy for monthly subscriptions with next-month cancellation.
```

---

## Setup

### Prerequisites

- Node.js 18+
- Redis server running on `localhost:6379`
- `yt-dlp.exe` in `backend/` root
- `ffmpeg.exe` in `backend/ffmpeg-master-latest-win64-gpl/bin/`

### 1. Backend Setup

```bash
cd backend
npm install
```

### 2. Configure Environment Variables

Edit `backend/.env`:

```env
JWT_SECRET="your-secret-key"
REDIS_URL="redis://localhost:6379"

# Gmail SMTP (see instructions below)
SMTP_HOST="smtp.gmail.com"
SMTP_PORT=587
SMTP_USER="your-email@gmail.com"
SMTP_PASS="your-16-char-app-password"
SMTP_FROM="LofiMaker <your-email@gmail.com>"
```

### 3. Gmail SMTP Setup (App Password)

1. Go to [Google Account Security](https://myaccount.google.com/security)
2. Enable **2-Step Verification** if not already enabled
3. Go to [App Passwords](https://myaccount.google.com/apppasswords)
4. Create an app password with name `LofiMaker`
5. Copy the 16-character password into `SMTP_PASS`
6. Set `SMTP_USER` and `SMTP_FROM` to your Gmail address

### 4. Database Setup

```bash
cd backend
npx prisma migrate dev
npx prisma generate
```

### 5. Frontend Setup

```bash
cd frontend
npm install
```

### 6. Run

```bash
# Terminal 1 - Backend
cd backend
npm run dev

# Terminal 2 - Frontend
cd frontend
npm run dev
```

- Backend runs on `http://localhost:4000`
- Frontend runs on `http://localhost:3000`

---

## API Routes

### Auth (`/api/auth`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/register` | No | Register new user |
| POST | `/login` | No | Login (returns JWT) |
| POST | `/verify-email` | No | Verify email with 6-digit code (rate limited) |
| POST | `/resend-code` | No | Resend verification code (rate limited) |
| GET | `/me` | Yes | Get current user profile |
| DELETE | `/delete-account` | Yes | Delete account and all data |

### Jobs (`/api/jobs`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/` | Yes | Create job (multipart: image + youtubeUrl) |
| GET | `/` | Yes | List user's jobs |
| GET | `/metadata` | No | Get YouTube video metadata |
| GET | `/preview` | No | Get audio preview |
| GET | `/download/:id` | No | Download processed video |
| GET | `/:id` | No | Get job status |

### Admin (`/api/admin`)

| Method | Endpoint | Auth | Roles | Description |
|--------|----------|------|-------|-------------|
| GET | `/users` | Yes | SUPER_ADMIN, ADMIN | List users (paginated) |
| PATCH | `/users/:id/role` | Yes | SUPER_ADMIN, ADMIN | Update user role |
| GET | `/stats` | Yes | SUPER_ADMIN | System statistics |
| GET | `/jobs` | Yes | SUPER_ADMIN, ADMIN | All jobs (paginated) |

---

## Database Schema

### User

| Field | Type | Description |
|-------|------|-------------|
| id | String (UUID) | Primary key |
| email | String | Unique email |
| password | String | Hashed with bcrypt |
| isVerified | Boolean | 18+ age confirmation |
| emailVerified | Boolean | Email OTP verified |
| role | String | `SUPER_ADMIN` / `ADMIN` / `SUBSCRIBED_USER` / `AGENCY_USER` / `PRO_PLUS_USER` / `FREE_USER` |
| isLifetime | Boolean | Lifetime subscription status |
| subscriptionExpiresAt | DateTime? | Expiry date for monthly subs |
| discountCode | String? | Active discount code |
| verificationCode | String? | 6-digit OTP |
| verificationCodeExpiry | DateTime? | Code expiry (10 min) |
| googleId | String? | Google OAuth ID |
| youtubeToken | String? | YouTube refresh token |
| createdAt | DateTime | Account creation date |

### Job

| Field | Type | Description |
|-------|------|-------------|
| id | String (UUID) | Primary key |
| userId | String | Foreign key to User |
| youtubeUrl | String | Source YouTube URL |
| title | String | Job title |
| description | String? | Optional description |
| imageUrl | String? | Path to uploaded image |
| status | String | PENDING / DOWNLOADING / PROCESSING / UPLOADING / COMPLETED / FAILED |
| progress | Int | 0-100 |
| autoUpload | Boolean | Auto-upload to YouTube after processing |
| outputUrl | String? | Path to generated video |
| errorMessage | String? | Error details on failure |
| createdAt | DateTime | Job creation date |
| updatedAt | DateTime | Last update |

### Notification

| Field | Type | Description |
|-------|------|-------------|
| id | String (UUID) | Primary key |
| userId | String | Recipient user ID |
| title | String | Notification title |
| message | String | Detail message |
| type | String | `INFO` / `SUCCESS` / `WARNING` / `ERROR` |
| isRead | Boolean | Read status |
| link | String? | Optional dashboard link |
| createdAt | DateTime | Timestamp |

---

## Auth Flow

```
Register ──> Verification Email Sent ──> Enter 6-Digit Code ──> Dashboard
                                              │
Login ──> Email Verified? ──No──> Auto-resend code ──> Redirect to /verify-email
              │
             Yes ──> JWT issued ──> Dashboard (role-based view)
```

---

## Testing Checklist

1. **Register** - POST `/api/auth/register` with `{ email, password, isVerified: true }` - check inbox for code
2. **Verify** - POST `/api/auth/verify-email` with `{ email, code }` - should return JWT
3. **Login** - POST `/api/auth/login` - should return JWT with role
4. **Dashboard** - Visit `/dashboard` - see role-appropriate view
5. **RBAC** - Set user to `SUPER_ADMIN` via Prisma Studio (`npx prisma studio`), test admin endpoints
6. **Free Limit** - Create 3 jobs as `FREE_USER`, verify 4th is rejected with `FREE_LIMIT_REACHED`
7. **Full Flow** - Register > Verify Email > Login > Dashboard > Create Job
