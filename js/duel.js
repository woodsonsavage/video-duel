// ============================================================
// The Duel screen: the core "few minutes at a time" loop.
// Two videos show up, you watch/skim, and pick a winner.
// ============================================================

let currentPair = null;
let allVideosCache = [];

async function initDuelPage() {
  requireCurrentPersonOrPrompt(async (person) => {
    renderPersonBadge();
    await ensureSeeded();
    await refreshHeaderStats();
    await loadNewPair();
  });

  wireAddVideoModal(async () => {
    await loadNewPair();
  });

  document.getElementById("skip-pair").onclick = () => loadNewPair();
}

async function refreshHeaderStats() {
  const stats = await fetchStats();
  const person = getCurrentPerson();
  const you = stats[person] || { totalDuels: 0, streak: 0 };
  const dadStats = stats.dad || { totalDuels: 0 };
  const daughterStats = stats.daughter || { totalDuels: 0 };
  const el = document.getElementById("header-stats");
  const streakText = you.streak > 1 ? ` · 🔥 ${you.streak}-day streak` : "";
  el.textContent = `${PEOPLE.dad.emoji} ${PEOPLE.dad.label}: ${dadStats.totalDuels || 0} duels   ${PEOPLE.daughter.emoji} ${PEOPLE.daughter.label}: ${daughterStats.totalDuels || 0} duels${streakText}`;
}

function pickPair(videos) {
  if (videos.length < 2) return null;
  const withCount = videos.map((v) => ({
    v,
    count: (v.combined?.wins || 0) + (v.combined?.losses || 0),
  }));
  withCount.sort((a, b) => a.count - b.count);
  const poolSize = Math.max(6, Math.ceil(videos.length * 0.5));
  const pool = withCount.slice(0, poolSize).map((x) => x.v);
  const a = pool[Math.floor(Math.random() * pool.length)];
  let b = pool[Math.floor(Math.random() * pool.length)];
  let tries = 0;
  while (b.id === a.id && tries < 20) {
    b = pool[Math.floor(Math.random() * pool.length)];
    tries++;
  }
  if (b.id === a.id) {
    // pool had only one distinct video somehow; fall back to full list
    const others = videos.filter((v) => v.id !== a.id);
    b = others[Math.floor(Math.random() * others.length)];
  }
  return Math.random() < 0.5 ? [a, b] : [b, a];
}

async function loadNewPair() {
  const container = document.getElementById("duel-cards");
  container.classList.add("loading");
  allVideosCache = await fetchAllVideos();

  if (allVideosCache.length < 2) {
    container.innerHTML = `<div class="empty-state">Add at least 2 videos to start dueling — tap "＋ Add a video" above.</div>`;
    container.classList.remove("loading");
    return;
  }

  currentPair = pickPair(allVideosCache);
  renderPair(currentPair);
  container.classList.remove("loading");
}

function renderPair([videoA, videoB]) {
  const container = document.getElementById("duel-cards");
  container.innerHTML = "";
  [videoA, videoB].forEach((video, idx) => {
    const card = document.createElement("div");
    card.className = "duel-card";
    card.innerHTML = `
      <div class="thumb-wrap" data-id="${video.id}">
        <img src="${youtubeThumb(video.youtubeId)}" alt="${escapeHtml(video.title)}" class="thumb-img" />
        <button class="play-btn" aria-label="Play preview">▶</button>
      </div>
      <div class="duel-meta">
        <div class="duel-title">${escapeHtml(video.title)}</div>
        <div class="duel-artist">${escapeHtml(video.artist || "")}</div>
      </div>
      <button class="pick-winner-btn" data-id="${video.id}">This one wins →</button>
    `;
    container.appendChild(card);

    const thumbWrap = card.querySelector(".thumb-wrap");
    thumbWrap.addEventListener("click", () => {
      if (thumbWrap.querySelector("iframe")) return;
      thumbWrap.innerHTML = `<iframe src="https://www.youtube.com/embed/${video.youtubeId}?autoplay=1" title="${escapeHtml(
        video.title
      )}" frameborder="0" allow="autoplay; encrypted-media" allowfullscreen></iframe>`;
    });

    card.querySelector(".pick-winner-btn").addEventListener("click", () => {
      const winnerId = video.id;
      const loserId = idx === 0 ? videoB.id : videoA.id;
      handleWinner(winnerId, loserId);
    });
  });
}

async function handleWinner(winnerId, loserId) {
  const person = getCurrentPerson();
  const note = document.getElementById("duel-note").value.trim();
  document.getElementById("duel-note").value = "";

  const winnerRef = db.collection(VIDEOS_COL).doc(winnerId);
  const loserRef = db.collection(VIDEOS_COL).doc(loserId);

  await db.runTransaction(async (tx) => {
    const winnerSnap = await tx.get(winnerRef);
    const loserSnap = await tx.get(loserRef);
    const winner = winnerSnap.data();
    const loser = loserSnap.data();

    const [wCombined, lCombined] = updateElo(winner.combined.elo, loser.combined.elo);
    const [wPersonal, lPersonal] = updateElo(winner[person].elo, loser[person].elo);

    // One update() call per doc — Firestore transactions don't like being
    // asked to patch the same document twice.
    tx.update(winnerRef, {
      "combined.elo": wCombined,
      "combined.wins": (winner.combined.wins || 0) + 1,
      [`${person}.elo`]: wPersonal,
      [`${person}.wins`]: (winner[person].wins || 0) + 1,
    });
    tx.update(loserRef, {
      "combined.elo": lCombined,
      "combined.losses": (loser.combined.losses || 0) + 1,
      [`${person}.elo`]: lPersonal,
      [`${person}.losses`]: (loser[person].losses || 0) + 1,
    });
  });

  const winnerVideo = allVideosCache.find((v) => v.id === winnerId);
  const loserVideo = allVideosCache.find((v) => v.id === loserId);

  await db.collection(DUELS_COL).add({
    winnerId,
    loserId,
    winnerTitle: winnerVideo ? winnerVideo.title : "",
    loserTitle: loserVideo ? loserVideo.title : "",
    voter: person,
    note: note || "",
    ts: firebase.firestore.FieldValue.serverTimestamp(),
  });

  await recordDuelStats(person);
  await refreshHeaderStats();
  bumpSessionCounter();
  await loadNewPair();
}

let sessionDuelCount = 0;
function bumpSessionCounter() {
  sessionDuelCount++;
  const el = document.getElementById("session-count");
  if (el) el.textContent = `${sessionDuelCount} duel${sessionDuelCount === 1 ? "" : "s"} this session`;
}

document.addEventListener("DOMContentLoaded", initDuelPage);
