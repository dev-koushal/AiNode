# Container deployment

The Compose setup builds the frontend and API from source. It does not manage AWS, the host Nginx service, TLS certificates, or MongoDB Atlas.

## Keep the current AWS routing

The containers bind only to loopback on the existing expected ports:

- Frontend: `127.0.0.1:5173`
- API: `127.0.0.1:8000`

Keep the current Nginx TLS configuration and route `/api/` to port `8000` and all other paths to port `5173`. The frontend uses relative `/api` URLs in the container build, so the browser stays on the same HTTPS origin and the existing reverse proxy continues to own TLS and API routing. If the current Nginx upstream ports differ, set `WEB_HOST_PORT` and `API_HOST_PORT` in the root `.env` to match them before starting Compose. If host Nginx sets `Cross-Origin-Opener-Policy`, use `same-origin-allow-popups` there too so it does not override the frontend response. Do not expose these container ports through the EC2 security group; public traffic should continue to enter through the existing Nginx listener.

## Configure secrets and public frontend settings

1. Copy the root `.env.example` to `.env`. Fill in the Firebase web settings and, if used, Cloudinary settings. These values are embedded in the built frontend; Firebase web configuration is public by design.
2. Copy `agentic ai project/backend/.env.example` to `agentic ai project/backend/.env`.
3. Set the production site origin in both `CLIENT_URL` and `FRONTEND_URL` without a trailing slash, then fill the database, JWT, encryption, OAuth, Razorpay, and OpenAI values used by this app.
4. Set `FIREBASE_PROJECT_ID` to the same project ID used by the frontend. Login verifies Firebase ID tokens against Firebase's public signing keys, so this route does not require a private service-account key. If other server code needs privileged Firebase Admin APIs, set `FIREBASE_SERVICE_ACCOUNT_JSON` or use the file mount override.

Use the same Firebase project for the frontend web configuration and the backend service account. The Google OAuth authorized JavaScript origins and redirect URIs must also match the public domain and configured callback paths.

## Build and start

From the repository root, after the ignored environment files are configured:

```sh
docker compose build
docker compose up -d
docker compose ps
```

For the file-based Firebase Admin credential, add `-f compose.firebase-file.yaml` to each `docker compose` command above.

The API provides `/healthz` for process liveness and `/readyz` for MongoDB readiness. The Compose health check uses `/healthz`; check `/readyz` when confirming database connectivity. Review `docker compose logs backend frontend` after startup.

To stop the containers without removing images:

```sh
docker compose down
```

The `.env` files and the running AWS environment are not changed by adding this setup. A container rollout is a separate operation; preserve the current host Nginx configuration and verify its upstreams and environment values before switching running containers.
