// ============================================================
// Library page: every video in the pool, sorted by artist, with a
// quick search box — the point is to make it easy to check whether
// a video is already in before adding it again.
// ============================================================

let libraryVideosCache = [];

async function initLibraryPage() {
  requireCurrentPersonOrPrompt(async () => {
    renderPersonBadge();
    await ensureSeeded();
    await loadLibrary();
  });

  wireAddVideoModal(async () => {
    await loadLibrary();
  });

  document.getElementById("library-filter").addEventListener("input", renderLibraryList);
}

async function loadLibrary() {
  libraryVideosCache = await fetchAllVideos();
  renderLibraryList();
}

// Sort/group key: the artist name with a leading "The " ignored, and any
// trailing " · 1996"-style year stripped off — so seeded videos (which
// store "Artist · Year" in the artist field) and freshly-added videos
// (which usually don't) sort the same way.
function artistSortKey(video) {
  let a = (video.artist || "").split("·")[0].trim();
  a = a.replace(/^The\s+/i, "");
  return a || video.title;
}

function displayArtist(video) {
  return (video.artist || "").split("·")[0].trim() || "Unknown artist";
}

function renderLibraryList() {
  const filterText = (document.getElementById("library-filter").value || "").trim().toLowerCase();
  const countEl = document.getElementById("library-count");
  const container = document.getElementById("library-list");

  const filtered = libraryVideosCache.filter((v) => {
    if (!filterText) return true;
    return (
      (v.title || "").toLowerCase().includes(filterText) ||
      (v.artist || "").toLowerCase().includes(filterText)
    );
  });

  filtered.sort((a, b) => {
    const artistCompare = artistSortKey(a).localeCompare(artistSortKey(b), undefined, { sensitivity: "base" });
    if (artistCompare !== 0) return artistCompare;
    return (a.title || "").localeCompare(b.title || "", undefined, { sensitivity: "base" });
  });

  countEl.textContent = filterText
    ? `${filtered.length} of ${libraryVideosCache.length} videos`
    : `${libraryVideosCache.length} videos in the pool`;

  if (filtered.length === 0) {
    container.innerHTML = `<div class="empty-state">No matches — that probably means it's not in the list yet. Go add it!</div>`;
    return;
  }

  let html = "";
  let lastLetter = null;
  filtered.forEach((v) => {
    const letter = artistSortKey(v).charAt(0).toUpperCase() || "#";
    const letterKey = /[A-Z]/.test(letter) ? letter : "#";
    if (letterKey !== lastLetter) {
      html += `<div class="library-letter">${letterKey}</div>`;
      lastLetter = letterKey;
    }
    html += `
      <div class="library-row">
        <img class="rank-thumb" src="${youtubeThumb(v.youtubeId)}" alt="" />
        <div class="rank-meta">
          <div class="rank-title">${escapeHtml(v.title)}</div>
          <div class="rank-artist">${escapeHtml(displayArtist(v))}</div>
        </div>
      </div>
    `;
  });

  container.innerHTML = html;
}

document.addEventListener("DOMContentLoaded", initLibraryPage);
