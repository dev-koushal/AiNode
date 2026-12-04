# ⚡ AInode — Agentic AI Platform

An AI workspace for building custom agents that can reason, use external tools, and perform real-world actions.

Built with **LangGraph, MCP, React, Node.js, MongoDB, and OpenAI** and deployed on **AWS EC2 with Docker, Nginx, and HTTPS**.

**Live:** https://982600.xyz

## ✨ Features

- 🤖 Custom AI agents with configurable instructions and tools
- 🧠 LangGraph-based agent workflows and persistent conversations
- 🔌 MCP integrations with Gmail, Google Calendar, Notion, and YouTube
- 🔐 User-scoped integrations with OAuth
- ✅ Approval-based execution for consequential actions
- 🎬 Resumable multi-GB YouTube uploads using 8 MB chunks
- 💳 Razorpay-based credits and payments
- ☁️ Dockerized AWS deployment with Nginx and HTTPS

## 🏗️ Architecture

```text
User
 ↓
React + Vite
 ↓
Node.js + Express
 ↓
LangGraph
 ↓
MCP Tools
 ↓
Gmail / Calendar / Notion / YouTube
 ↓
External APIs
```

Supporting services:

- **MongoDB Atlas** — database and persistent state
- **OpenAI** — LLM and vision
- **Firebase / Google OAuth** — authentication
- **Razorpay** — payments

## 🎬 Large Video Uploads

Large videos bypass the backend completely.

```text
Browser
   ↓
Backend → Create YouTube Upload Session
   ↓
YouTube → Upload URL
   ↓
Browser → 8 MB chunks → YouTube
```

Uploads support:

- Resumable transfers
- Automatic retry
- Upload progress
- Pause/resume
- Network interruption recovery

This prevents large files from consuming the limited EC2 server memory.

## 🛠️ Tech Stack

**Frontend:** React, Vite, Tailwind CSS

**Backend:** Node.js, Express, LangGraph, MCP, Zod

**Database & Auth:** MongoDB Atlas, Mongoose, Firebase Admin, Google OAuth, JWT

**Integrations:** OpenAI, YouTube API, Gmail, Google Calendar, Notion, Razorpay

**Infrastructure:** AWS EC2, Docker, Nginx, Let's Encrypt

## 🚀 Production

```text
Internet
   ↓
Nginx + HTTPS
   ↓
┌───────────────┬───────────────┐
│   Frontend    │    Backend    │
│ Docker        │ Docker        │
└───────────────┴───────┬───────┘
                        ↓
                 MongoDB + APIs
```

Production deployment uses Docker containers on AWS EC2 with Nginx as the public reverse proxy.

## 🧪 Engineering Challenges

| Challenge | Solution |
|---|---|
| Multi-GB uploads | Direct browser → YouTube resumable uploads |
| EC2 memory limits | Local Docker builds + 1 GiB swap |
| Production `502` | Traced Nginx → Docker → application logs → MCP configuration |
| `www` CORS issues | Exact-origin CORS allowlisting |
| OAuth production issues | Domain verification and production OAuth configuration |
| Backend exposure | Localhost-bound containers behind Nginx |

## 💻 Local Development

### Backend

```bash
cd backend
npm install
npm run dev
```

Runs on:

```text
http://localhost:8000
```

### Frontend

Create `frontend/.env.development`:

```env
VITE_SERVER_URL=http://localhost:8000
```

Then:

```bash
cd frontend
npm install
npm run dev
```

Runs on:

```text
http://localhost:5173
```

> Keep API keys, OAuth credentials, `.env` files, and Firebase service-account files out of Git.

## 🗺️ Roadmap

- [x] Agentic workflows with LangGraph
- [x] MCP tool integrations
- [x] Google OAuth
- [x] YouTube resumable uploads
- [x] Razorpay integration
- [x] Docker deployment
- [x] AWS EC2 deployment
- [x] Nginx + HTTPS
- [ ] GitHub Actions CI/CD
- [ ] Redis + BullMQ
- [ ] SSE streaming improvements

---

Built to move AI agents beyond chat and into real-world tool execution.
