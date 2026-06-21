/* ============================================================
   DroneVid — front-end script
   ============================================================ */

/* ---------------- clock ---------------- */
function tickClock() {
  const el = document.getElementById('clock');
  if (!el) return;
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  el.textContent = `${pad(now.getUTCHours())}:${pad(now.getUTCMinutes())}:${pad(now.getUTCSeconds())} UTC`;
}
setInterval(tickClock, 1000);
tickClock();

document.getElementById('year').textContent = new Date().getFullYear();

/* ---------------- load clips and render ---------------- */
async function loadClips() {
  // cache-bust so admin edits show up without waiting on CDN
  const res = await fetch(`clips.json?t=${Date.now()}`);
  if (!res.ok) throw new Error(`clips.json HTTP ${res.status}`);
  const data = await res.json();
  return Array.isArray(data.clips) ? data.clips : [];
}

function animateCount(target) {
  const el = document.getElementById('unit-count');
  let cur = 0;
  const step = () => {
    cur += 1;
    el.textContent = String(cur).padStart(3, '0');
    if (cur < target) setTimeout(step, 80);
  };
  if (target > 0) step();
  else el.textContent = '000';
}

function renderGrid(clips) {
  const grid = document.getElementById('video-grid');
  grid.innerHTML = '';
  if (clips.length === 0) {
    grid.innerHTML = `<div class="empty">// NO_CLIPS_AVAILABLE</div>`;
    return;
  }
  clips.forEach((clip) => {
    const card = document.createElement('article');
    card.className = 'card';
    card.dataset.id = clip.id;
    card.innerHTML = `
      <span class="card-tag">${escapeHtml(clip.tag)}</span>
      <span class="card-corner tl"></span>
      <span class="card-corner tr"></span>
      <span class="card-corner bl"></span>
      <span class="card-corner br"></span>
      <div class="card-thumb">
        <img src="${escapeAttr(clip.poster)}" alt="${escapeAttr(clip.name)} preview" loading="lazy" />
        <div class="card-play" aria-hidden="true"></div>
      </div>
      <div class="card-foot">
        <span class="card-id">${escapeHtml(clip.id)}</span>
        <span class="card-name">${escapeHtml(clip.name)}</span>
        <span class="card-size">${escapeHtml(clip.size)}</span>
      </div>
    `;
    card.addEventListener('click', () => openPlayer(clip));
    grid.appendChild(card);
  });
}

function renderTable(clips) {
  const table = document.getElementById('archive-table');
  table.innerHTML = '';
  const head = document.createElement('div');
  head.className = 'archive-row head';
  head.innerHTML = `
    <span class="col-id">ID</span>
    <span class="col-name">FILENAME</span>
    <span class="col-dim">DIMENSIONS</span>
    <span class="col-size">SIZE</span>
    <span class="col-fmt">FORMAT</span>
  `;
  table.appendChild(head);

  clips.forEach((clip) => {
    const row = document.createElement('div');
    row.className = 'archive-row';
    row.innerHTML = `
      <span class="col-id">${escapeHtml(clip.id)}</span>
      <span class="col-name">${escapeHtml(clip.name)}.mp4</span>
      <span class="col-dim">${escapeHtml(clip.dim)}</span>
      <span class="col-size">${escapeHtml(clip.size)}</span>
      <span class="col-fmt">${escapeHtml(clip.fmt)}</span>
    `;
    row.addEventListener('click', () => openPlayer(clip));
    table.appendChild(row);
  });
}

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}
function escapeAttr(s) { return escapeHtml(s); }

/* ---------------- player lightbox ---------------- */
const player = document.getElementById('player');
const playerVideo = document.getElementById('player-video');
const playerClose = document.getElementById('player-close');
const playerId = document.getElementById('player-id');
const playerTitle = document.getElementById('player-title');

function openPlayer(clip) {
  playerVideo.src = clip.file;
  playerId.textContent = clip.id;
  playerTitle.textContent = `${clip.name} // ${clip.dim}`;
  player.classList.add('is-open');
  player.setAttribute('aria-hidden', 'false');
  playerVideo.play().catch(() => { /* autoplay may be blocked; controls remain */ });
  document.body.style.overflow = 'hidden';
}

function closePlayer() {
  player.classList.remove('is-open');
  player.setAttribute('aria-hidden', 'true');
  playerVideo.pause();
  playerVideo.removeAttribute('src');
  playerVideo.load();
  document.body.style.overflow = '';
}

playerClose.addEventListener('click', closePlayer);
player.addEventListener('click', (e) => {
  if (e.target === player) closePlayer();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && player.classList.contains('is-open')) closePlayer();
});

/* ---------------- boot ---------------- */
(async () => {
  try {
    const clips = await loadClips();
    animateCount(clips.length);
    renderGrid(clips);
    renderTable(clips);
  } catch (err) {
    console.error(err);
    document.getElementById('video-grid').innerHTML =
      `<div class="empty">// FAILED_TO_LOAD_CLIPS</div>`;
  }
})();
