import { cert, applicationDefault, getApps, initializeApp } from 'firebase-admin/app';

// Locally: GOOGLE_APPLICATION_CREDENTIALS points to the key file.
// On a host: put the whole key JSON in FIREBASE_SERVICE_ACCOUNT_JSON instead.
export function ensureFirebase() {
  if (getApps().length) return;
  const json = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  initializeApp({ credential: json ? cert(JSON.parse(json)) : applicationDefault() });
}