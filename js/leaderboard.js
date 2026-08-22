// ============================================================
// Leaderboard page: ranked lists (combined, plus one per person),
// the "biggest disagreements" callout, and a recent-activity feed.
// ============================================================

const MIN_DUELS_FOR_RANK = 1; // show a video once it's been in at least 1 duel
const MIN_DUELS_FOR_DISAGREEMENT = 2; // per-person duels needed before comparing ranks

let activeTab = "combined";

async function initLeaderboardPage() {
  requireCurrentPersonOrPrompt(async () => {
    renderPersonBadge();
    await ensureSeeded();
    await renderAll();
  });

  wireAddVideoModal(renderAll);

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeTab = btn.dataset.tab;
      renderLeaderboardList();
    });
  });
}

let videosCache = [];

async function renderAll() {
  videosCache = await fetchAllVideos();
  renderLeaderboardList();
  renderDisagreements();
  await renderActivity();
}

function rankedList(track) {
  return videosCache
    .filter((v) => {
      const r = getTrack(v, track);
      return (r.wins || 0) + (r.losses || 0) >= MIN_DUELS_FOR_RANK;
    })
    .sort((a, b) => getTrack(b, track).elo - getTrack(a, track).elo);
}

function renderLeaderboardList() {
  const list = rankedList(activeTab);
  const container = document.getElementById("leaderboard-list");

  if (list.length === 0) {
    container.innerHTML = `<div class="empty-state">No duels in this category yet — head to the Duel tab and start voting!</div>`;
    return;
  }

  container.innerHTML = list
    .map((v, i) => {
      const record = getTrack(v, activeTab);
      const medal = i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `${i + 1}.`;
      return `
        <div class="rank-row">
          <div class="rank-medal">${medal}</div>
          <img class="rank-thumb" src="${youtubeThumb(v.youtubeId)}" alt="" />
          <div class="rank-meta">
            <div class="rank-title">${escapeHtml(v.title)}</div>
            <div class="rank-artist">${escapeHtml(v.artist || "")}</div>
          </div>
          <div class="rank-score">
            <div class="rank-elo">${Math.round(record.elo)}</div>
            <div class="rank-record">${record.wins || 0}W – ${record.losses || 0}L</div>
          </div>
        </div>
      `;
    })
    .join("");
}

function renderDisagreements() {
  const container = document.getElementById("disagreements-list");

  // Rank position (0 = best) per person, per video — computed once per
  // person so any number of players works, not just two.
  const personKeys = Object.keys(PEOPLE);
  const rankOfByPerson = {};
  personKeys.forEach((key) => {
    rankOfByPerson[key] = new Map(rankedListEligible(key).map((v, i) => [v.id, i]));
  });

  // Every unique pair of people (e.g. with 3 people: dad-daughter,
  // dad-mom, daughter-mom) — so the "biggest gaps" list surfaces
  // disagreements between any two of you, not just a fixed pair.
  const pairs = [];
  for (let i = 0; i < personKeys.length; i++) {
    for (let j = i + 1; j < personKeys.length; j++) {
      pairs.push([personKeys[i], personKeys[j]]);
    }
  }

  const withGap = [];
  videosCache.forEach((v) => {
    pairs.forEach(([a, b]) => {
      const rankA = rankOfByPerson[a].get(v.id);
      const rankB = rankOfByPerson[b].get(v.id);
      if (rankA === undefined || rankB === undefined) return;
      const gap = Math.abs(rankA - rankB);
      if (gap > 0) {
        withGap.push({ v, a, b, gap, rankA: rankA + 1, rankB: rankB + 1 });
      }
    });
  });

  withGap.sort((x, y) => y.gap - x.gap);
  const top = withGap.slice(0, 5);

  if (top.length === 0) {
    container.innerHTML = `<div class="empty-state">Once you've each dueled a few videos, this will show where your rankings disagree the most — great conversation starters.</div>`;
    return;
  }

  container.innerHTML = top
    .map(
      (x) => `
      <div class="disagreement-row">
        <img class="rank-thumb" src="${youtubeThumb(x.v.youtubeId)}" alt="" />
        <div class="rank-meta">
          <div class="rank-title">${escapeHtml(x.v.title)}</div>
          <div class="rank-artist">${escapeHtml(x.v.artist || "")}</div>
        </div>
        <div class="gap-detail">
          ${PEOPLE[x.a].emoji} #${x.rankA} vs ${PEOPLE[x.b].emoji} #${x.rankB}
        </div>
      </div>
    `
    )
    .join("");
}

function rankedListEligible(track) {
  return videosCache
    .filter((v) => {
      const r = getTrack(v, track);
      return (r.wins || 0) + (r.losses || 0) >= MIN_DUELS_FOR_DISAGREEMENT;
    })
    .sort((a, b) => getTrack(b, track).elo - getTrack(a, track).elo);
}

async function renderActivity() {
  const container = document.getElementById("activity-list");
  const snap = await db.collection(DUELS_COL).orderBy("ts", "desc").limit(20).get();
  if (snap.empty) {
    container.innerHTML = `<div class="empty-state">No duels yet — get voting!</div>`;
    return;
  }
  container.innerHTML = snap.docs
    .map((d) => {
      const x = d.data();
      const p = PEOPLE[x.voter] || { emoji: "🎧", label: x.voter };
      const when = x.ts && x.ts.toDate ? timeAgo(x.ts.toDate()) : "";
      return `
        <div class="activity-row">
          <div class="activity-line"><strong>${p.emoji} ${p.label}</strong> picked <strong>${escapeHtml(
        x.winnerTitle
      )}</strong> over <em>${escapeHtml(x.loserTitle)}</em></div>
          ${x.note ? `<div class="activity-note">“${escapeHtml(x.note)}”</div>` : ""}
          <div class="activity-when">${when}</div>
        </div>
      `;
    })
    .join("");
}

function timeAgo(date) {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return "just now";
  const mins = Math.floor(seconds / 60);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

document.addEventListener("DOMContentLoaded", initLeaderboardPage);
