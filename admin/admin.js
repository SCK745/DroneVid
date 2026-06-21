/* ============================================================
   DroneVid — admin console
   ============================================================ */

const REPO_OWNER = 'SCK745';
const REPO_NAME = 'DroneVid';
const BRANCH = 'main';
const API_BASE = `https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/contents`;

const $ = (id) => document.getElementById(id);
document.getElementById('year').textContent = new Date().getFullYear();

/* ---------------- token storage ---------------- */
const TOKEN_KEY = 'dronevid_pat';
function getToken() { return sessionStorage.getItem(TOKEN_KEY) || ''; }
function setToken(t) {
  if (t) sessionStorage.setItem(TOKEN_KEY, t);
  else sessionStorage.removeItem(TOKEN_KEY);
}

function setAuthState(authed, who) {
  document.body.classList.toggle('is-authed', authed);
  $('auth-text').textContent = authed ? `AUTH_OK // ${who}` : 'UNAUTHENTICATED';
}

async function verifyToken(token) {
  if (!token) return { ok: false, msg: 'empty token' };
  const res = await fetch(`https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}`, {
    headers: authHeaders(token),
  });
  if (!res.ok) {
    return { ok: false, msg: `repo check failed (HTTP ${res.status})` };
  }
  const repo = await res.json();
  if (!repo.permissions || !repo.permissions.push) {
    return { ok: false, msg: 'token lacks push permission to this repo' };
  }
  return { ok: true, msg: `verified for ${repo.full_name}` };
}

function authHeaders(token = getToken()) {
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };
}

/* ---------------- token UI wiring ---------------- */
const patInput = $('pat-input');
const authResult = $('auth-result');

$('pat-save').addEventListener('click', async () => {
  const t = patInput.value.trim();
  authResult.className = 'auth-result';
  authResult.textContent = '// VERIFYING…';
  const v = await verifyToken(t);
  if (v.ok) {
    setToken(t);
    setAuthState(true, `${REPO_OWNER}/${REPO_NAME}`);
    authResult.className = 'auth-result ok';
    authResult.textContent = `// ${v.msg.toUpperCase()}`;
    patInput.value = '';
    loadAndRenderClips();
  } else {
    setToken('');
    setAuthState(false);
    authResult.className = 'auth-result err';
    authResult.textContent = `// ERROR: ${v.msg}`;
  }
});

$('pat-clear').addEventListener('click', () => {
  setToken('');
  setAuthState(false);
  authResult.className = 'auth-result';
  authResult.textContent = '// TOKEN_CLEARED';
});

(async () => {
  const existing = getToken();
  if (existing) {
    const v = await verifyToken(existing);
    if (v.ok) {
      setAuthState(true, `${REPO_OWNER}/${REPO_NAME}`);
      authResult.className = 'auth-result ok';
      authResult.textContent = `// RESTORED // ${v.msg.toUpperCase()}`;
    } else {
      setToken('');
      setAuthState(false);
    }
  }
  loadAndRenderClips();
})();

/* ---------------- GitHub Contents API helpers ---------------- */
async function ghGet(path) {
  const res = await fetch(`${API_BASE}/${encodePath(path)}?ref=${BRANCH}`, {
    headers: authHeaders(),
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`GET ${path} → HTTP ${res.status}`);
  return res.json();
}

async function ghPut(path, base64Content, message, sha) {
  const body = { message, content: base64Content, branch: BRANCH };
  if (sha) body.sha = sha;
  const res = await fetch(`${API_BASE}/${encodePath(path)}`, {
    method: 'PUT',
    headers: { ...authHeaders(), 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`PUT ${path} → HTTP ${res.status} ${text.slice(0, 200)}`);
  }
  return res.json();
}

async function ghDelete(path, message, sha) {
  const res = await fetch(`${API_BASE}/${encodePath(path)}`, {
    method: 'DELETE',
    headers: { ...authHeaders(), 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, sha, branch: BRANCH }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`DELETE ${path} → HTTP ${res.status} ${text.slice(0, 200)}`);
  }
  return res.json();
}

function encodePath(p) {
  return p.split('/').map(encodeURIComponent).join('/');
}

/* ---------------- clips.json round-trip ---------------- */
async function loadClipsFromRepo() {
  const meta = await ghGet('clips.json');
  if (!meta) return { clips: [], sha: null };
  const decoded = atob((meta.content || '').replace(/\s/g, ''));
  let parsed;
  try { parsed = JSON.parse(decoded); }
  catch { parsed = { clips: [] }; }
  return { clips: Array.isArray(parsed.clips) ? parsed.clips : [], sha: meta.sha };
}

async function loadClipsAnonymous() {
  // before auth, just hit raw file via Pages so the user can see the list
  const res = await fetch(`../clips.json?t=${Date.now()}`);
  if (!res.ok) return [];
  const data = await res.json();
  return Array.isArray(data.clips) ? data.clips : [];
}

async function loadAndRenderClips() {
  const list = $('clip-list');
  list.innerHTML = `<div class="empty">// LOADING_CLIPS</div>`;
  try {
    let clips;
    if (getToken()) {
      const r = await loadClipsFromRepo();
      clips = r.clips;
    } else {
      clips = await loadClipsAnonymous();
    }
    renderClipList(clips);
  } catch (err) {
    list.innerHTML = `<div class="empty">// FAILED_TO_LOAD: ${escapeHtml(err.message)}</div>`;
  }
}

function renderClipList(clips) {
  const list = $('clip-list');
  list.innerHTML = '';
  if (clips.length === 0) {
    list.innerHTML = `<div class="empty">// NO_CLIPS</div>`;
    return;
  }
  clips.forEach((clip) => {
    const row = document.createElement('div');
    row.className = 'clip-row';
    row.innerHTML = `
      <img class="thumb" src="../${escapeAttr(clip.poster)}?t=${Date.now()}" alt="" />
      <div class="info">
        <span class="id">${escapeHtml(clip.id)}</span>
        <span class="name">${escapeHtml(clip.name)}</span>
        <span class="meta">${escapeHtml(clip.dim)} // ${escapeHtml(clip.size)} // ${escapeHtml(clip.tag)}</span>
      </div>
      <button class="btn danger" data-id="${escapeAttr(clip.id)}">DELETE</button>
    `;
    row.querySelector('button').addEventListener('click', () => onDelete(clip));
    list.appendChild(row);
  });
}

async function onDelete(clip) {
  if (!getToken()) { alert('Sign in with a PAT first.'); return; }
  if (!confirm(`Delete ${clip.name}? This removes the video, poster, and the JSON entry. Cannot be undone.`)) return;

  setProgress(0, `// FETCHING_LATEST_CLIPS_JSON`);
  try {
    const { clips, sha: clipsSha } = await loadClipsFromRepo();

    setProgress(20, `// DELETING_VIDEO`);
    const vidMeta = await ghGet(clip.file);
    if (vidMeta) await ghDelete(clip.file, `admin: delete ${clip.file}`, vidMeta.sha);

    setProgress(50, `// DELETING_POSTER`);
    const posMeta = await ghGet(clip.poster);
    if (posMeta) await ghDelete(clip.poster, `admin: delete ${clip.poster}`, posMeta.sha);

    setProgress(80, `// UPDATING_CLIPS_JSON`);
    const next = { clips: clips.filter((c) => c.id !== clip.id) };
    const body = base64FromString(JSON.stringify(next, null, 2) + '\n');
    await ghPut('clips.json', body, `admin: remove ${clip.name} from clips.json`, clipsSha);

    setProgress(100, `// DONE — site rebuilds in ~30s`, 'ok');
    loadAndRenderClips();
  } catch (err) {
    setProgress(0, `// ERROR: ${err.message}`, 'err');
  }
}

/* ---------------- add flow ---------------- */
const addForm = $('add-form');
const addFile = $('add-file');
const previewBox = $('preview');
const previewCanvas = $('preview-canvas');

let pendingPosterBlob = null;

addFile.addEventListener('change', async () => {
  pendingPosterBlob = null;
  previewBox.hidden = true;
  const f = addFile.files?.[0];
  if (!f) return;
  // auto-fill name from filename
  const stem = f.name.replace(/\.[^.]+$/, '').replace(/[^A-Za-z0-9_\-]/g, '_');
  if (!$('add-name').value) $('add-name').value = stem;

  try {
    setProgress(5, `// GENERATING_POSTER`);
    const { blob, width, height } = await generatePoster(f, 2);
    pendingPosterBlob = blob;

    // draw to preview canvas
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const ctx = previewCanvas.getContext('2d');
      ctx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
      ctx.drawImage(img, 0, 0, previewCanvas.width, previewCanvas.height);
      URL.revokeObjectURL(url);
    };
    img.src = url;
    previewBox.hidden = false;
    setProgress(15, `// POSTER_READY (${width}x${height})`, 'ok');
  } catch (err) {
    setProgress(0, `// POSTER_ERROR: ${err.message}`, 'err');
  }
});

addForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!getToken()) { alert('Sign in with a PAT first.'); return; }

  const file = addFile.files?.[0];
  const name = $('add-name').value.trim();
  const tag = $('add-tag').value.trim();
  if (!file || !name || !tag) return;
  if (!pendingPosterBlob) {
    setProgress(0, `// NO_POSTER — re-select the file`, 'err'); return;
  }

  const submitBtn = $('add-submit');
  submitBtn.disabled = true;

  try {
    setProgress(5, `// READING_VIDEO`);
    const videoB64 = await fileToBase64(file);
    const posterB64 = await blobToBase64(pendingPosterBlob);

    setProgress(15, `// FETCHING_LATEST_CLIPS_JSON`);
    const { clips, sha: clipsSha } = await loadClipsFromRepo();

    // build paths and id
    const id = nextId(clips);
    const safeName = name.replace(/[^A-Za-z0-9_\-]/g, '_');
    const videoPath = `videos/${safeName}.mp4`;
    const posterPath = `posters/${safeName}.jpg`;

    // check for collision
    if (clips.some((c) => c.name === safeName || c.file === videoPath)) {
      throw new Error(`a clip named ${safeName} already exists`);
    }

    setProgress(35, `// UPLOADING_VIDEO (${formatSize(file.size)})`);
    await ghPut(videoPath, videoB64, `admin: add ${videoPath}`);

    setProgress(70, `// UPLOADING_POSTER`);
    await ghPut(posterPath, posterB64, `admin: add ${posterPath}`);

    setProgress(85, `// UPDATING_CLIPS_JSON`);
    const dim = await videoDimensions(file);
    const newEntry = {
      id,
      name: safeName,
      file: videoPath,
      poster: posterPath,
      tag,
      dim,
      size: formatSize(file.size),
      fmt: 'H.264',
    };
    const next = { clips: [...clips, newEntry] };
    const body = base64FromString(JSON.stringify(next, null, 2) + '\n');
    await ghPut('clips.json', body, `admin: add ${safeName} to clips.json`, clipsSha);

    setProgress(100, `// DONE — site rebuilds in ~30s`, 'ok');
    addForm.reset();
    previewBox.hidden = true;
    pendingPosterBlob = null;
    loadAndRenderClips();
  } catch (err) {
    setProgress(0, `// ERROR: ${err.message}`, 'err');
  } finally {
    submitBtn.disabled = false;
  }
});

/* ---------------- helpers ---------------- */

function setProgress(pct, text, cls) {
  $('progress').hidden = false;
  $('progress-fill').style.width = `${pct}%`;
  const t = $('progress-text');
  t.textContent = text;
  t.className = 'progress-text' + (cls ? ' ' + cls : '');
}

function nextId(clips) {
  const nums = clips.map((c) => parseInt(String(c.id || '').replace(/\D/g, ''), 10)).filter((n) => !isNaN(n));
  const max = nums.length ? Math.max(...nums) : 0;
  return `CL_${String(max + 1).padStart(3, '0')}`;
}

function formatSize(bytes) {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)}KB`;
  return `${(bytes / (1024 * 1024)).toFixed(0)}MB`;
}

async function videoDimensions(file) {
  return new Promise((resolve) => {
    const v = document.createElement('video');
    v.preload = 'metadata';
    v.src = URL.createObjectURL(file);
    v.onloadedmetadata = () => {
      const dim = `${v.videoWidth}x${v.videoHeight}`;
      URL.revokeObjectURL(v.src);
      resolve(dim || 'unknown');
    };
    v.onerror = () => resolve('unknown');
  });
}

async function generatePoster(file, atSeconds = 2) {
  return new Promise((resolve, reject) => {
    const v = document.createElement('video');
    v.muted = true;
    v.preload = 'auto';
    v.playsInline = true;
    v.src = URL.createObjectURL(file);

    let seeked = false;

    v.onloadeddata = () => {
      const t = Math.min(atSeconds, Math.max(0, (v.duration || 0) - 0.1));
      v.currentTime = t;
    };
    v.onseeked = () => {
      if (seeked) return;
      seeked = true;
      try {
        const canvas = document.createElement('canvas');
        const targetW = 960;
        const ratio = v.videoHeight / v.videoWidth || 9 / 16;
        canvas.width = targetW;
        canvas.height = Math.round(targetW * ratio);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((blob) => {
          URL.revokeObjectURL(v.src);
          if (!blob) reject(new Error('canvas.toBlob returned null'));
          else resolve({ blob, width: canvas.width, height: canvas.height });
        }, 'image/jpeg', 0.82);
      } catch (e) {
        reject(e);
      }
    };
    v.onerror = () => reject(new Error('video failed to load'));
  });
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => {
      // result is "data:...;base64,XXXX"
      const s = String(r.result);
      const i = s.indexOf(',');
      resolve(i >= 0 ? s.slice(i + 1) : '');
    };
    r.onerror = () => reject(r.error || new Error('FileReader failed'));
    r.readAsDataURL(file);
  });
}
const blobToBase64 = fileToBase64;

function base64FromString(s) {
  // unicode-safe utf-8 → base64
  const bytes = new TextEncoder().encode(s);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}
function escapeAttr(s) { return escapeHtml(s); }
