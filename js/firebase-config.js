// ============================================================
// STEP 1 OF SETUP: paste your own Firebase project config below.
// See README.md for exactly how to get these values (takes ~5 minutes,
// free, no credit card).
// ============================================================
  const firebaseConfig = {
    apiKey: "AIzaSyDuT7NsWdz7giuIDXiI2sOjJPJy1_LiKQI",
    authDomain: "video-duel-3a3dd.firebaseapp.com",
    projectId: "video-duel-3a3dd",
    storageBucket: "video-duel-3a3dd.firebasestorage.app",
    messagingSenderId: "209017134740",
    appId: "1:209017134740:web:95172b2386e180ec1bde81",
    measurementId: "G-0DP3QRVBYN"
  };

// The two people using this app. Change the labels below to whatever
// you'd like — they show up everywhere in the app. (Internally the app
// still calls these two tracks "dad" and "daughter" — that's just an
// invisible database field name and never appears on screen.)
const PEOPLE = {
  dad: { key: "dad", label: "W", emoji: "🎸" },
  daughter: { key: "daughter", label: "R", emoji: "🎤" },
};
