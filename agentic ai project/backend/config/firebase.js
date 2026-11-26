import { cert, initializeApp } from "firebase-admin";
import { readFile } from "node:fs/promises";

// Firebase Admin is only needed by the Google sign-in verification route.
// Keep the API bootable when a developer has not installed its private key yet.
let app = null;
try {
  const contents = await readFile(new URL("../serviceAccountKey.json", import.meta.url), "utf8");
  const serviceAccount = JSON.parse(contents);
  if (serviceAccount.project_id && serviceAccount.private_key && serviceAccount.client_email) {
    app = initializeApp({ credential: cert(serviceAccount) });
  }
} catch {
  // The server can run without Firebase Admin; Google sign-in will need its key.
}

export { app };
