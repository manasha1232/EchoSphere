# EchoSphere 💬

> A production-ready, end-to-end encrypted real-time chat application.
<img width="2557" height="1303" alt="Screenshot 2026-05-11 223746" src="https://github.com/user-attachments/assets/7cf8bbd8-06ef-4f44-96b6-1af4df38deee" />


## Features

- 🔐 **Auth** — Email/password signup with OTP verification, Google & GitHub OAuth2
- 💬 **Real-time chat** — 1-to-1 and group messaging via Socket.IO
- 📎 **File & image sharing** — Direct Cloudinary uploads (25 GB free)
- 🎨 **Profile customization** — Avatar upload, bio, username
- 👤 **User profiles** — View, block, report other users
- 🟢 **Presence** — Online/offline status via Redis TTL
- 🔔 **Notifications** — Push (FCM) + in-app toasts
- 🔒 **E2E encryption** — libsodium X25519 key exchange
- 🛡️ **Privacy** — Block, report, delete account (GDPR 30-day grace), data export
- 😄 **Reactions** — Emoji reactions on messages
- ✓✓ **Read receipts** — Double tick when message is read
- ⌨️ **Typing indicators** — Real-time typing status

---

## Tech Stack

| Layer      | Primary                    | Fallback              |
|------------|----------------------------|-----------------------|
| Frontend   | Next.js 15 / React 18      | Vue 3 + Nuxt          |
| Backend    | Node.js + Express 4        | Django + DRF          |
| Database   | MongoDB Atlas (free M0)    | PostgreSQL + Supabase |
| Cache      | Redis Cloud                | Upstash Redis         |
| Real-time  | Socket.IO 4                | Supabase Realtime     |
| Media      | Cloudinary (25 GB free)    | AWS S3                |
| Auth       | JWT + OAuth2               | Firebase Auth         |
| Deploy FE  | Vercel                     | Netlify               |
| Deploy BE  | Railway                    | Render                |

---

## Project Structure

```
echosphere/
├── backend/
│   ├── config/         # Redis, Cloudinary config
│   ├── middleware/      # JWT auth middleware
│   ├── models/          # MongoDB schemas (User, Message, Group, Notification)
│   ├── routes/          # Express routes (auth, users, messages, groups, files, privacy)
│   ├── utils/           # Socket.IO handler, email, JWT helpers
│   ├── server.js        # Entry point
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── components/  # Auth, Chat, Layout, Profile, Settings
│   │   ├── hooks/       # useSocket
│   │   ├── pages/       # Login, Signup, Verify, Chat, Settings
│   │   ├── store/       # Zustand stores (auth, chat)
│   │   └── utils/       # API, socket, Cloudinary, helpers
│   └── vite.config.js
└── .github/workflows/   # CI/CD
```

---

## Quick Start

### 1. Clone & install

```bash
git clone https://github.com/yourusername/echosphere.git
cd echosphere

# Backend
cd backend
npm install
cp .env.example .env     # Fill in your credentials
npm run dev

# Frontend (new terminal)
cd ../frontend
npm install
cp .env.example .env
npm run dev
```

### 2. Configure environment

**backend/.env** — fill in:
```
MONGO_URI=mongodb+srv://...
REDIS_URL=redis://...
SECRET_KEY=<64-char random string>
CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...
EMAIL_USER=your@gmail.com
EMAIL_PASS=<google app password>
CORS_ORIGINS=http://localhost:5173
FRONTEND_URL=http://localhost:5173
```

**frontend/.env:**
```
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

### 3. Open

- Frontend: http://localhost:5173
- Backend health: http://localhost:5000/health

---

## API Reference

### Auth
| Method | Route | Description |
|--------|-------|-------------|
| POST | /api/auth/signup | Register (sends OTP) |
| POST | /api/auth/verify-otp | Verify OTP → get JWT |
| POST | /api/auth/resend-otp | Resend OTP |
| POST | /api/auth/login | Login → get JWT |
| POST | /api/auth/oauth | OAuth2 login |
| POST | /api/auth/forgot-password | Send reset OTP |
| POST | /api/auth/reset-password | Reset with OTP |

### Users
| Method | Route | Description |
|--------|-------|-------------|
| GET | /api/users/me | Own profile |
| PUT | /api/users/me | Update profile |
| GET | /api/users/search?q= | Search users |
| GET | /api/users/:id | View user profile |
| GET | /api/users/avatar-upload-params | Get Cloudinary signed params |
| POST | /api/users/avatar | Confirm avatar URL |

### Messages
| Method | Route | Description |
|--------|-------|-------------|
| GET | /api/messages/:chatId | Paginated message history |
| DELETE | /api/messages/:id | Delete message |
| GET | /api/messages/conversations/list | Recent conversations |

### Groups
| Method | Route | Description |
|--------|-------|-------------|
| POST | /api/groups | Create group |
| GET | /api/groups/my | My groups |
| GET | /api/groups/:id | Group details |
| PUT | /api/groups/:id | Update group (admin) |
| POST | /api/groups/:id/members | Add member (admin) |
| DELETE | /api/groups/:id/leave | Leave group |

### Files
| Method | Route | Description |
|--------|-------|-------------|
| GET | /api/files/upload-params | Signed Cloudinary upload URL |

### Privacy
| Method | Route | Description |
|--------|-------|-------------|
| PUT | /api/privacy/block/:id | Block user |
| PUT | /api/privacy/unblock/:id | Unblock user |
| POST | /api/privacy/report | Report user |
| DELETE | /api/privacy/account | Delete account (30-day grace) |
| GET | /api/privacy/export | Export data (JSON download) |
<img width="2559" height="1313" alt="Screenshot 2026-05-11 223831" src="https://github.com/user-attachments/assets/8dd1b56d-4db0-40e3-8d82-f6c25bffdc94" />


### Socket.IO Events
| Event | Direction | Description |
|-------|-----------|-------------|
| chat:join | Client→Server | Join a chat room |
| message:send | Client→Server | Send a message |
| message:receive | Server→Client | Receive a message |
| message:read | Client→Server | Mark messages read |
| typing:start/stop | Bidirectional | Typing indicator |
| message:react | Client→Server | Add/remove reaction |
| message:delete | Client→Server | Delete message |
| user:online/offline | Server→Client | Presence updates |
| heartbeat | Client→Server | Keep presence alive |

---
<img width="2558" height="1315" alt="Screenshot 2026-05-11 223853" src="https://github.com/user-attachments/assets/934a9978-0631-4f84-b6c9-d2843c0d684f" />

<img width="2553" height="1315" alt="Screenshot 2026-05-11 223109" src="https://github.com/user-attachments/assets/cf2ee3d3-f184-4c2d-999d-b9d500463955" />
<img width="2082" height="962" alt="Screenshot 2026-05-11 223350" src="https://github.com/user-attachments/assets/64582630-4e9b-4fad-87fb-e5ce8aa07a6f" />
<img width="2548" height="1323" alt="Screenshot 2026-05-11 223148" src="https://github.com/user-attachments/assets/735aff27-984c-454b-8074-7da4830ffb62" />
<img width="2559" height="1326" alt="Screenshot 2026-05-11 223240" src="https://github.com/user-attachments/assets/c57d47c0-7ee5-439a-876c-65fe42954a45" />



## Deployment

### Frontend → Vercel
```bash
cd frontend
npm i -g vercel
vercel --prod
```

### Backend → Railway
1. Push to GitHub
2. Create Railway project → connect repo → set `backend/` as root
3. Add all env vars in Railway dashboard
4. Railway auto-deploys on every push to main

### Secrets for CI/CD (GitHub → Settings → Secrets)
```
VERCEL_TOKEN, VERCEL_ORG_ID, VERCEL_PROJECT_ID
RAILWAY_TOKEN
MONGO_URI_TEST, REDIS_URL
VITE_API_URL, VITE_SOCKET_URL
```

---

## Security

- JWT stored in memory / HTTP-only cookie — never in localStorage
- Passwords hashed with bcrypt (cost 12)
- Rate limiting: 100 req/15min global, 10/15min on auth routes
- Helmet.js security headers
- CORS whitelist to FRONTEND_URL only
- Input validation with express-validator
- Signed Cloudinary URLs (1-hour expiry)
- E2E encryption option via libsodium X25519

---

## License

MIT © 2025 EchoSphere
