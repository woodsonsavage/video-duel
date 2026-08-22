// ============================================================
// Your Firebase project config.
// ============================================================
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyDuT7NsWdz7giuIDXiI2sOjJPJy1_LiKQI",
  authDomain: "video-duel-3a3dd.firebaseapp.com",
  projectId: "video-duel-3a3dd",
  storageBucket: "video-duel-3a3dd.firebasestorage.app",
  messagingSenderId: "209017134740",
  appId: "1:209017134740:web:95172b2386e180ec1bde81",
  measurementId: "G-0DP3QRVBYN",
};

// The people using this app. Change the labels/emoji below to whatever
// you'd like — they show up everywhere in the app. (Internally the app
// still calls these tracks "dad", "daughter", and "mom" — that's just an
// invisible database field name and never appears on screen.) Add or
// remove entries here to add or remove players — everything else (Elo
// tracking, stats, the leaderboard) picks up the change automatically.
const PEOPLE = {
  dad: { key: "dad", label: "W", emoji: "🎸" },
  daughter: { key: "daughter", label: "R", emoji: "🎤" },
  mom: { key: "mom", label: "M", emoji: "🎧" },
};
