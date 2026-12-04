import "dotenv/config";
import { applicationDefault, cert, initializeApp } from "firebase-admin";
import { readFile } from "node:fs/promises";

// Firebase Admin is only needed by the Google sign-in verification route.
// Credentials can be injected as a secret value or mounted as a private file.
let app = null;

try {
  let serviceAccount;
  const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();

  if (serviceAccountJson) {
    serviceAccount = JSON.parse(serviceAccountJson);
  } else {
    const credentialPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
    const legacyCredentialPath = new URL("../serviceAccountKey.json", import.meta.url);

    try {
      const contents = await readFile(credentialPath || legacyCredentialPath, "utf8");
      serviceAccount = JSON.parse(contents);
    } catch (error) {
      if (credentialPath) {
        throw new Error(`Could not load GOOGLE_APPLICATION_CREDENTIALS: ${error.message}`);
      }
    }
  }

  const projectId =
    serviceAccount?.project_id ||
    process.env.FIREBASE_PROJECT_ID ||
    process.env.GOOGLE_CLOUD_PROJECT ||
    process.env.GCLOUD_PROJECT;

  if (
    serviceAccount?.project_id &&
    serviceAccount?.private_key &&
    serviceAccount?.client_email
  ) {
    app = initializeApp({ credential: cert(serviceAccount) });
  } else if (projectId) {
    // Login only verifies Firebase ID tokens using Firebase's public signing
    // keys. ADC is needed only if another route calls a privileged Admin API.
    app = initializeApp({
      credential: applicationDefault(),
      projectId,
    });
  } else {
    console.warn(
      "Firebase Admin is not configured. Set FIREBASE_PROJECT_ID or provide a service-account credential; Google sign-in will return 503."
    );
  }
} catch (error) {
  console.error("Firebase Admin initialization failed:", error.message);
}

export { app };
