⚡ AInode — Full-Stack Agentic AI Platform

An autonomous, production-deployed AI workspace that connects conversational LLMs with real-world tools (YouTube, Gmail, Calendar, Notion, and Payments) via LangGraph & MCP.

🌟 Why AInode Stands Out

Most AI web apps stop at basic chat wrappers running on localhost. AInode is engineered for real-world production constraints:

🤖 Agentic Tool Execution (LangGraph + MCP): Spawns and orchestrates an internal Model Context Protocol (MCP) tool server subprocess to execute real actions across Google, Notion, and YouTube.

🎬 Multi-GB Resumable YouTube Uploads (Zero Server Load): Handles 1-hour+ multi-gigabyte video uploads directly from the browser in 8 MB chunks with 308 Resume Incomplete auto-recovery and a non-blocking floating Upload Capsule—without ever crashing the 1 GB RAM EC2 server.

🔒 Production AWS + Docker + Nginx Architecture: Self-hosted on AWS EC2 (Ubuntu) with Dockerized frontend & backend containers bound strictly to 127.0.0.1, behind Host Nginx with Let's Encrypt HTTPS and verified Google OAuth branding.

🏗️ System Architecture Flowchart

flowchart TB
    subgraph Client ["🌐 Public Internet & Browser"]
        U["👤 User Browser<br/>https://982600.xyz"]
        DNS["📡 DNS Resolution<br/>982600.xyz & www"]
    end

    subgraph AWS ["☁️ AWS EC2 Instance (ap-south-1 • Ubuntu • Security Group: 80/443 Public, 22 My IP)"]
        NGX["🛡️ Host Nginx<br/>Reverse Proxy + Certbot TLS"]

        subgraph Docker ["🐳 Docker Runtime (Localhost-Bound)"]
            FE["⚛️ Frontend Container<br/>nginx:alpine (127.0.0.1:8080 → :80)<br/>Static React + Vite Bundle"]
            BE["⚙️ Backend Container<br/>node:22-alpine (127.0.0.1:5000 → :8000)<br/>Express API + LangGraph"]
            MCP["🔌 MCP Subprocess<br/>Tool Orchestration Server"]
        end
    end

    subgraph External ["🌍 External Managed Services & APIs"]
        DB[("🍃 MongoDB Atlas<br/>Managed Database")]
        LLM["🧠 OpenAI API<br/>LLM & Vision"]
        GOOG["🔐 Google OAuth &<br/>Firebase Admin"]
        YT["📺 YouTube Data API v3<br/>Direct Resumable Uploads"]
        NOTION["📝 Notion API"]
        PAY["💳 Razorpay<br/>Payments"]
    end

    U --> DNS --> NGX
    NGX -- "/ (SPA)" --> FE
    NGX -- "/api/" --> BE
    BE <--> MCP
    BE --> DB
    BE --> LLM
    BE --> GOOG
    BE --> NOTION
    BE --> PAY
    U -. "Direct 8 MB Chunked PUTs<br/>(Bypasses EC2 RAM/Nginx)" .-> YT
    BE -. "Session Init (JSON Only)" .-> YT

    style Client fill:#0f172a,stroke:#3b82f6,stroke-width:2px,color:#f8fafc
    style AWS fill:#111827,stroke:#f59e0b,stroke-width:2px,color:#f8fafc
    style Docker fill:#1e1b4b,stroke:#a855f7,stroke-width:2px,color:#f8fafc
    style External fill:#0d1812,stroke:#22c55e,stroke-width:2px,color:#f8fafc

    style U fill:#1d4ed8,stroke:#60a5fa,color:#ffffff
    style DNS fill:#0e7490,stroke:#22d3ee,color:#ffffff
    style NGX fill:#7e22ce,stroke:#c084fc,color:#ffffff
    style FE fill:#0369a1,stroke:#38bdf8,color:#ffffff
    style BE fill:#1e40af,stroke:#60a5fa,color:#ffffff
    style MCP fill:#6d28d9,stroke:#a78bfa,color:#ffffff
    style DB fill:#15803d,stroke:#4ade80,color:#ffffff
    style LLM fill:#4338ca,stroke:#818cf8,color:#ffffff
    style GOOG fill:#b45309,stroke:#fbbf24,color:#ffffff
    style YT fill:#b91c1c,stroke:#f87171,color:#ffffff
    style NOTION fill:#334155,stroke:#94a3b8,color:#ffffff
    style PAY fill:#0f766e,stroke:#2dd4bf,color:#ffffff



🎬 Non-Blocking Large Video Upload Architecture

Routing multi-GB videos through a small EC2 instance (~908 MiB RAM) causes Nginx timeouts and OOM crashes. AInode solves this using YouTube Data API v3 Resumable Uploads with a global React UploadProvider:

sequenceDiagram
    autonumber
    participant Browser as ⚛️ Browser (UploadProvider + Capsule)
    participant Backend as ⚙️ EC2 Backend (Express)
    participant YouTube as 📺 YouTube Data API v3

    Browser->>Backend: POST /api/youtube/upload-session (JSON metadata only)
    Backend->>YouTube: Init Resumable Session (OAuth Bearer Token + Origin)
    YouTube-->>Backend: 200 OK + Location: uploadUrl
    Backend-->>Browser: Return { uploadUrl } (Zero video bytes touch EC2)

    loop Every 8 MB Chunk (Background — Chat Never Blocked)
        Browser->>YouTube: PUT uploadUrl (Content-Range: bytes start-end/total)
        YouTube-->>Browser: 308 Resume Incomplete (Range: bytes=0-end)
    end

    Note over Browser,YouTube: On network drop → Query offset (bytes */total) & resume without resetting to 0%

    Browser->>YouTube: Final Chunk PUT
    YouTube-->>Browser: 200 OK + YouTube Video ID (https://youtu.be/id)



🚀 Engineering Highlights & Production Challenges Solved

Challenge

Root Cause

Production Solution

Multi-GB Video Uploads Failing (>3 MB)

Nginx proxy body limits, request timeouts, and 908 MiB EC2 RAM ceiling.

Offloaded binary transfer directly from browser to YouTube in 8 MB resumable chunks with AbortController pause/resume and a floating Upload Capsule.

EC2 OOM During Vite Builds

Running vite build on a memory-constrained EC2 instance triggered OOM kills.

Separated build compute from runtime compute by building Docker images locally, adding a 1 GiB swap safety valve, and expanding EBS to 20 GiB.

Production 502 Bad Gateway

@langchain/mcp-adapters ^2.0.1 strict Zod validation crashed the backend on startup.

Diagnosed via docker ps -a (Restarting (1)) and docker logs, ruled out Docker env-dropping with an isolated child_process.spawn test, and removed legacy transport/mode keys.

WWW Subdomain CORS & OAuth 403

Exact-origin CORS blocked www.982600.xyz; Google OAuth was stuck in Testing mode.

Implemented exact-origin allowlisting (apex + www) with credentials: true, added static Privacy/Terms pages, verified domain via DNS TXT in Google Search Console, and published OAuth branding.

Defense-in-Depth Networking

Exposing backend ports publicly bypasses TLS and Nginx controls.

Blocked port 5000 in AWS Security Groups, bound containers strictly to 127.0.0.1, and mounted Firebase Admin keys as read-only (:ro).

🛠️ Tech Stack

Frontend: React, Vite, Tailwind CSS, Global Background UploadProvider + Floating UploadCapsule

Backend: Node.js 22 (Alpine), Express.js, LangGraph, @langchain/mcp-adapters, Zod

Database & Auth: MongoDB Atlas, Firebase Admin SDK, Google OAuth 2.0 (Verified Production Branding), JWT HTTP-only Cookies

Integrations: OpenAI API, YouTube Data API v3, Gmail, Google Calendar, Notion API, Razorpay

Infrastructure: AWS EC2 (ap-south-1), Docker, Host Nginx Reverse Proxy, Let's Encrypt / Certbot HTTPS

💻 Local Development Setup

AInode cleanly isolates local development from production using Vite's automatic .env.development and .env.production resolution so local edits never affect live traffic.

1. Clone the Repository

git clone https://github.com/<your-username>/<your-repo-name>.git
cd <your-repo-name>



2. Configure & Run Backend

Create backend/.env with your local credentials (MONGO_URI, CLIENT_URL=http://localhost:5173, OPENAI_API_KEY, OAuth & Razorpay keys) and place your serviceAccountKey.json in backend/:

cd backend
npm install
npm run dev



Backend runs on http://localhost:8000.

3. Configure & Run Frontend

Create frontend/.env.development:

VITE_SERVER_URL=http://localhost:8000



Then start the dev server:

cd frontend
npm install
npm run dev



Frontend runs on http://localhost:5173.

🐳 Production Deployment Flow (Local Build → AWS EC2)

flowchart LR
    A["💻 VS Code<br/>Local Edit"] --> B["🐳 Docker Build<br/>ainode-backend &<br/>ainode-frontend"]
    B --> C["📦 Export .tar<br/>docker save"]
    C --> D["🔐 SCP Transfer<br/>to AWS EC2"]
    D --> E["🔄 Load & Swap<br/>docker load & run<br/>(127.0.0.1)"]
    E --> F["✅ Live on HTTPS<br/>https://982600.xyz"]

    style A fill:#1e3a8a,stroke:#60a5fa,color:#fff
    style B fill:#581c87,stroke:#c084fc,color:#fff
    style C fill:#92400e,stroke:#fbbf24,color:#fff
    style D fill:#0e7490,stroke:#22d3ee,color:#fff
    style E fill:#166534,stroke:#4ade80,color:#fff
    style F fill:#065f46,stroke:#34d399,color:#fff



🗺️ Roadmap

[x] Containerize frontend & backend with Docker on AWS EC2 + Nginx HTTPS

[x] Verify Google OAuth Branding & Domain Ownership (982600.xyz)

[x] Implement non-blocking multi-GB resumable YouTube uploads

[ ] Automate builds & deployments via GitHub Actions CI/CD + Container Registry

[ ] Add Redis + BullMQ background queues and SSE token streaming

Built and deployed with ☕ and real production debugging by AInode
