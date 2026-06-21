/* ============================================================
   DroneVid — front-end script
   ============================================================ */

const CLIPS = [
  {
    id: 'CL_001',
    name: 'DJI_0056',
    file: 'videos/DJI_0056.mp4',
    poster: 'posters/DJI_0056.jpg',
    tag: 'DJI',
    dim: '960x540',
    size: '23MB',
    fmt: 'H.264',
  },
  {
    id: 'CL_002',
    name: 'DJI_0160',
    file: 'videos/DJI_0160.mp4',
    poster: 'posters/DJI_0160.jpg',
    tag: 'DJI',
    dim: '960x540',
    size: '14MB',
    fmt: 'H.264',
  },
  {
    id: 'CL_003',
    name: 'DJI_0161',
    file: 'videos/DJI_0161.mp4',
    poster: 'posters/DJI_0161.jpg',
    tag: 'DJI',
    dim: '1920x1080',
    size: '54MB',
    fmt: 'H.264',
  },
  {
    id: 'CL_004',
    name: 'M300_VIDEO',
    file: 'videos/M300-Video.mp4',
    poster: 'posters/M300-Video.jpg',
    tag: 'MATRICE_300',
    dim: '1920x1080',
    size: '13MB',
    fmt: 'H.264',
  },
];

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

/* ---------------- year + count ---------------- */
document.getElementById('year').textContent = new Date().getFullYear();
const unitCount = document.getElementById('unit-count');
let target = CLIPS.length;
let cur = 0;
const countInterval = setInterval(() => {
  cur += 1;
  unitCount.textContent = String(cur).padStart(3, '0');
  if (cur >= target) clearInterval(countInterval);
}, 80);

/* ---------------- card grid ---------------- */
const grid = document.getElementById('video-grid');
CLIPS.forEach((clip) => {
  const card = document.createElement('article');
  card.className = 'card';
  card.dataset.id = clip.id;
  card.innerHTML = `
    <span class="card-tag">${clip.tag}</span>
    <span class="card-corner tl"></span>
    <span class="card-corner tr"></span>
    <span class="card-corner bl"></span>
    <span class="card-corner br"></span>
    <div class="card-thumb">
      <img src="${clip.poster}" alt="${clip.name} preview" loading="lazy" />
      <div class="card-play" aria-hidden="true"></div>
    </div>
    <div class="card-foot">
      <span class="card-id">${clip.id}</span>
      <span class="card-name">${clip.name}</span>
      <span class="card-size">${clip.size}</span>
    </div>
  `;
  card.addEventListener('click', () => openPlayer(clip));
  grid.appendChild(card);
});

/* ---------------- archive table ---------------- */
const table = document.getElementById('archive-table');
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

CLIPS.forEach((clip) => {
  const row = document.createElement('div');
  row.className = 'archive-row';
  row.innerHTML = `
    <span class="col-id">${clip.id}</span>
    <span class="col-name">${clip.name}.mp4</span>
    <span class="col-dim">${clip.dim}</span>
    <span class="col-size">${clip.size}</span>
    <span class="col-fmt">${clip.fmt}</span>
  `;
  row.addEventListener('click', () => openPlayer(clip));
  table.appendChild(row);
});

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
