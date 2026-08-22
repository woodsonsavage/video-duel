// ============================================================
// Shared logic used by every page: Firebase init, "who am I"
// person switching, video CRUD helpers, and the Add-Video modal.
// ============================================================

firebase.initializeApp(FIREBASE_CONFIG);
const db = firebase.firestore();

const VIDEOS_COL = "videos";
const DUELS_COL = "duels";
const STATS_DOC = "stats/summary";

// ---------- Person identity (who is using this device right now) ----------

function getCurrentPerson() {
  return localStorage.getItem("mvd_person");
}

function setCurrentPerson(key) {
  localStorage.setItem("mvd_person", key);
}

function requireCurrentPersonOrPrompt(onReady) {
  const existing = getCurrentPerson();
  if (existing && PEOPLE[existing]) {
    onReady(existing);
    return;
  }
  showPersonPicker(onReady);
}

function showPersonPicker(onReady) {
  const overlay = document.getElementById("person-picker");
  overlay.classList.add("visible");
  Object.values(PEOPLE).forEach((p) => {
    const btn = overlay.querySelector(`[data-person="${p.key}"]`);
    if (btn) {
      btn.onclick = () => {
        setCurrentPerson(p.key);
        overlay.classList.remove("visible");
        onReady(p.key);
      };
    }
  });
}

function renderPersonBadge() {
  const el = document.getElementById("person-badge");
  if (!el) return;
  const person = getCurrentPerson();
  if (!person || !PEOPLE[person]) {
    el.textContent = "";
    return;
  }
  const p = PEOPLE[person];
  el.textContent = `${p.emoji} ${p.label}`;
  el.onclick = () => showPersonPicker((newPerson) => {
    location.reload();
  });
}

// ---------- Video helpers ----------

function newVideoDoc({ title, artist, youtubeId, addedBy }) {
  const doc = {
    title,
    artist: artist || "",
    youtubeId,
    addedBy: addedBy || "unknown",
    addedAt: firebase.firestore.FieldValue.serverTimestamp(),
    combined: { elo: ELO_START, wins: 0, losses: 0 },
  };
  // One Elo track per person in PEOPLE — add someone to PEOPLE and every
  // new video automatically gets a track for them.
  Object.keys(PEOPLE).forEach((key) => {
    doc[key] = { elo: ELO_START, wins: 0, losses: 0 };
  });
  return doc;
}

// Safe accessor for a video's per-track record (combined, or a person's
// key). Older videos saved before a person was added to PEOPLE won't have
// that person's field yet — this treats it as a fresh, untouched track
// instead of crashing, and the field fills in on that person's first duel.
function getTrack(video, key) {
  return (video && video[key]) || { elo: ELO_START, wins: 0, losses: 0 };
}

async function fetchAllVideos() {
  const snap = await db.collection(VIDEOS_COL).get();
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

async function ensureSeeded() {
  const snap = await db.collection(VIDEOS_COL).limit(1).get();
  if (!snap.empty) return;
  const batch = db.batch();
  SEED_VIDEOS.forEach((v) => {
    const ref = db.collection(VIDEOS_COL).doc();
    batch.set(ref, newVideoDoc({ title: v.title, artist: `${v.artist}${v.year ? " · " + v.year : ""}`, youtubeId: v.youtubeId, addedBy: "seed" }));
  });
  await batch.commit();
}

function youtubeThumb(youtubeId) {
  return `https://img.youtube.com/vi/${youtubeId}/mqdefault.jpg`;
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str || "";
  return div.innerHTML;
}

function extractYoutubeId(input) {
  const trimmed = input.trim();
  // Already a bare ID
  if (/^[\w-]{11}$/.test(trimmed)) return trimmed;
  try {
    const url = new URL(trimmed);
    if (url.hostname.includes("youtu.be")) {
      return url.pathname.replace("/", "");
    }
    if (url.searchParams.get("v")) return url.searchParams.get("v");
    // /embed/ID or /shorts/ID
    const parts = url.pathname.split("/").filter(Boolean);
    if (parts.length >= 2 && (parts[0] === "embed" || parts[0] === "shorts")) {
      return parts[1];
    }
  } catch (e) {
    /* not a URL */
  }
  return null;
}

async function fetchOEmbedTitle(youtubeId) {
  try {
    const res = await fetch(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(
        "https://www.youtube.com/watch?v=" + youtubeId
      )}&format=json`
    );
    if (!res.ok) return null;
    const data = await res.json();
    return { title: data.title, artist: data.author_name };
  } catch (e) {
    return null;
  }
}

// ---------- Add Video modal (shared markup lives on each page) ----------

function wireAddVideoModal(onAdded) {
  const openBtn = document.getElementById("open-add-video");
  const modal = document.getElementById("add-video-modal");
  const closeBtn = document.getElementById("close-add-video");
  const form = document.getElementById("add-video-form");
  const urlInput = document.getElementById("av-url");
  const titleInput = document.getElementById("av-title");
  const artistInput = document.getElementById("av-artist");
  const status = document.getElementById("av-status");

  if (!openBtn || !modal) return;

  openBtn.onclick = () => {
    modal.classList.add("visible");
    status.textContent = "";
  };
  closeBtn.onclick = () => modal.classList.remove("visible");
  modal.addEventListener("click", (e) => {
    if (e.target === modal) modal.classList.remove("visible");
  });

  urlInput.addEventListener("blur", async () => {
    const id = extractYoutubeId(urlInput.value);
    if (!id) return;
    status.textContent = "Looking up video info…";
    const meta = await fetchOEmbedTitle(id);
    if (meta) {
      if (!titleInput.value) titleInput.value = meta.title || "";
      if (!artistInput.value) artistInput.value = meta.artist || "";
      status.textContent = "Got it! Edit below if needed.";
    } else {
      status.textContent = "Couldn't auto-fill — just type the title/artist.";
    }
  });

  form.onsubmit = async (e) => {
    e.preventDefault();
    const id = extractYoutubeId(urlInput.value);
    if (!id) {
      status.textContent = "Hmm, that doesn't look like a YouTube link. Paste the full URL.";
      return;
    }
    const person = getCurrentPerson();
    status.textContent = "Saving…";
    await db.collection(VIDEOS_COL).add(
      newVideoDoc({
        title: titleInput.value || "Untitled",
        artist: artistInput.value || "",
        youtubeId: id,
        addedBy: person || "unknown",
      })
    );
    form.reset();
    modal.classList.remove("visible");
    if (onAdded) onAdded();
  };
}

// ---------- Stats / streaks ----------

async function recordDuelStats(personKey) {
  const ref = db.doc(STATS_DOC);
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const today = new Date().toISOString().slice(0, 10);
    const data = snap.exists ? snap.data() : {};
    const person = data[personKey] || { totalDuels: 0, lastDuelDate: null, streak: 0, longestStreak: 0 };

    person.totalDuels = (person.totalDuels || 0) + 1;

    if (person.lastDuelDate !== today) {
      const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
      person.streak = person.lastDuelDate === yesterday ? (person.streak || 0) + 1 : 1;
      person.longestStreak = Math.max(person.longestStreak || 0, person.streak);
      person.lastDuelDate = today;
    }

    data[personKey] = person;
    tx.set(ref, data, { merge: true });
  });
}

async function fetchStats() {
  const snap = await db.doc(STATS_DOC).get();
  return snap.exists ? snap.data() : {};
}
