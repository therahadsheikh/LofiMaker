# Project Status & Tasks

## Current Status (Feb 7, 2026)
- **Backend**: Node.js/Express + Prisma (SQLite).
  - **Auth**: Register/Login, email verification, Super Admin role creation.
  - **Jobs**: Job creation, queueing (BullMQ), status polling, 15s preview.
  - **Media**: FFmpeg processing (lofi effects), auto-upload logic.
  - **Subscriptions**: Support for Lifetime, Monthly, Discount codes, and Expiry.
  - **Marketing**: Marketing Popup/Banner system (global or targeted) and email marketing simulation.
  - **Cleanup**: 48h auto-cleanup for temp files.
  - **Batches**: YouTube Playlist & Spotify track/playlist support via Batch model.
  - **Channel Monitoring**: Follow & Fetch auto-pilot — poll up to 10 YouTube channels per user, auto-create lofi jobs on new uploads.
  - **Thumbnail Engine**: FFmpeg drawtext overlay of title + "Lofi Version" onto user's custom thumbnail template.
  - **Dynamic Pricing**: PricingTier model with CRUD API for Super Admin.
  - **Global Settings**: Key-value store for affiliate commission rates, limits, and system config.
  - **Affiliate System**: Affiliate applications, referral tracking, conversion recording, admin approval queue.
  - **Notifications**: User notification system with bell icon, unread count, and automated alerts for account/affiliate status changes.
- **Frontend**: Next.js 14.
  - **Wizard**: `JobCreationFlow.tsx` with YouTube/Spotify multi-source support, Auto-Upload toggle, and Audio Preview.
  - **Themes**: Dark Mode implemented with persistent state.
  - **Admin**: Extended controls — user roles, subscriptions, pricing tiers, global settings, marketing popups, affiliate management.
  - **Dashboard**: Notification bell, marketing banners, followed channels, affiliate dashboard, batch-aware job tables.

## Remaining Tasks
- [x] **Fix Metadata Fetching**: Robust handling of yt-dlp "NA" values.
- [x] **YouTube Upload**: Integrated `googleapis` logic.
- [x] **Dark Mode**: CSS support and UI toggle.
- [x] **Subscription Controls**: Admin can set lifetime/expiry/discounts.
- [x] **Marketing Banners**: Backend API for login popups.
- [x] **Marketing UI**: Frontend banner display (`MarketingBanner.tsx`) and Admin popup management (`PopupManager.tsx`).
- [x] **Batch Processing**: YouTube Playlist & Spotify support with per-track jobs and batch progress view.
- [x] **Notification System**: Notification model, backend triggers, and frontend bell component.
- [ ] **Google/YouTube OAuth**: Add `CLIENT_ID` and valid OAuth flow (awaiting production keys).
- [x] **Policy Pages**: Create Terms and Refund policy routes.

## Phase 2: Automation & Growth (Completed)

### 1. Follow & Fetch (Auto-Pilot Mode)
- [x] **Channel Monitoring**: `FollowedChannel` model + polling service (30 min interval) for up to 10 channels per user.
- [x] **Auto-Pipeline**: Detect new video -> Download -> Apply Lofi Effects -> Render with Template -> Auto-Upload.
- [x] **Thumbnail Engine**: `thumbnail.service.ts` overlays original title + "Lofi Version" text onto user's custom template.
- [x] **Frontend**: `FollowedChannels.tsx` component with follow/unfollow, template management, auto-upload toggle.

### 2. Infrastructure Optimization (Lowering Costs)
- [ ] **Job Deduplication**: Check cache for existing renders of the same YouTube URL to save CPU.
- [ ] **Resolution Scaling**: Implement 720p/1080p logic in `ffmpeg.service.ts` based on user tier.
- [ ] **S3/R2 Integration**: Move file handling from local disk to S3-compatible storage.

### 3. Monetization & Business Logic
- [x] **Dynamic Pricing UI**: `PricingManager.tsx` — Super Admin CRUD for pricing tiers ($19/$39/$79 etc).
- [x] **Force-Assign Premium**: Button in user table to grant lifetime premium to influencers/partners.
- [x] **Global Commission Settings**: `GlobalSettings.tsx` — admin panel for affiliate rates, limits, system config.
- [x] **Affiliate Portal**: `AffiliateDashboard.tsx` — user apply/track, `AffiliateManager.tsx` — admin approve/reject.
- [ ] **Watermark System**: Apply "Powered by LofiMaker" overlay for Free Tier users.

## Phase 3: Advanced Marketing
- [ ] **Social Sharing**: One-click sharing of generated video to Twitter/TikTok.
- [ ] **AI Title Optimizer**: Suggest SEO-friendly Lofi titles using basic keyword mapping.


## Known Issues
- YouTube upload requires valid OAuth tokens from user channel connection.
- Spotify integration requires `SPOTIFY_CLIENT_ID` in `.env`.


