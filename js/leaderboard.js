// ============================================================
// Leaderboard page: ranked lists (combined / dad / daughter),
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
    .filter((v) => (v[track].wins || 0) + (v[track].losses || 0) >= MIN_DUELS_FOR_RANK)
    .sort((a, b) => b[track].elo - a[track].elo);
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
      const record = v[activeTab];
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
  const dadRanked = rankedListEligible("dad");
  const daughterRanked = rankedListEligible("daughter");

  const dadRankOf = new Map(dadRanked.map((v, i) => [v.id, i]));
  const daughterRankOf = new Map(daughterRanked.map((v, i) => [v.id, i]));

  const shared = videosCache.filter((v) => dadRankOf.has(v.id) && daughterRankOf.has(v.id));

  const withGap = shared
    .map((v) => ({
      v,
      gap: Math.abs(dadRankOf.get(v.id) - daughterRankOf.get(v.id)),
      dadRank: dadRankOf.get(v.id) + 1,
      daughterRank: daughterRankOf.get(v.id) + 1,
    }))
    .sort((a, b) => b.gap - a.gap)
    .slice(0, 5);

  if (withGap.length === 0 || withGap[0].gap === 0) {
    container.innerHTML = `<div class="empty-state">Once you've each dueled a few videos, this will show where your rankings disagree the most — great conversation starters.</div>`;
    return;
  }

  container.innerHTML = withGap
    .filter((x) => x.gap > 0)
    .map(
      (x) => `
      <div class="disagreement-row">
        <img class="rank-thumb" src="${youtubeThumb(x.v.youtubeId)}" alt="" />
        <div class="rank-meta">
          <div class="rank-title">${escapeHtml(x.v.title)}</div>
          <div class="rank-artist">${escapeHtml(x.v.artist || "")}</div>
        </div>
        <div class="gap-detail">
          ${PEOPLE.dad.emoji} #${x.dadRank} vs ${PEOPLE.daughter.emoji} #${x.daughterRank}
        </div>
      </div>
    `
    )
    .join("");
}

function rankedListEligible(track) {
  return videosCache
    .filter((v) => (v[track].wins || 0) + (v[track].losses || 0) >= MIN_DUELS_FOR_DISAGREEMENT)
    .sort((a, b) => b[track].elo - a[track].elo);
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
