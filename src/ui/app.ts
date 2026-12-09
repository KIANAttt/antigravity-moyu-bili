import {
  App,
  applyDocumentTheme,
  applyHostStyleVariables,
} from '@modelcontextprotocol/ext-apps';

interface AuthState {
  loggedIn: boolean;
  uname: string;
  mid: number;
}

interface StealthSettings {
  opacity: number;
  brightness: number;
  saturation: number;
  playerHeight: number;
  audioOnly: boolean;
  autoHideOnLeave: boolean;
  preferQuality: number;
}

interface VideoListItem {
  bvid: string;
  aid?: number;
  cid?: number;
  title: string;
  owner: string;
  durationText: string;
  duration?: number;
  progress?: number;
}

interface VideoPage {
  cid: number;
  page: number;
  part: string;
  duration: number;
  durationText: string;
}

interface ResolvedVideo {
  info: {
    bvid: string;
    aid: number;
    cid: number;
    title: string;
    owner: string;
    duration: number;
    durationText: string;
    pages: VideoPage[];
  };
  cid: number;
  resumeTime: number;
  history: VideoListItem[];
  play: {
    mode: 'mp4' | 'dash';
    videoUrl: string;
    audioUrl: string;
    quality: number;
    acceptQuality: number[];
    acceptDescription: string[];
    iframeUrl: string;
  };
}

type TabKey = 'search' | 'feed' | 'toview' | 'fav' | 'history';

const FAKE_TICKER_LINES = [
  ['[vite]', 'hmr update /src/runtime/scheduler.ts (14ms)'],
  ['[tsc]', 'incremental check passed: 0 errors, 0 warnings'],
  ['[vitest]', 'src/proxy.spec.ts (12 tests) 38ms'],
  ['[esbuild]', 'dist/worker.mjs  48.2kb  done in 21ms'],
  ['[cargo]', 'Finished dev [unoptimized + debuginfo] target(s) in 0.42s'],
  ['[lint]', 'eslint --cache: 184 files clean'],
];

const BOSS_LOG_HTML = `<span class="dim">$ pnpm run build:watch</span>
<span class="hl">[17:12:04.118] INFO  workspace:</span> scanning 14 packages in workspace graph
<span class="hl">[17:12:04.390] INFO  tsc:</span> starting incremental compilation (tsconfig.base.json)
<span class="ok">[17:12:05.014] PASS  tsc:</span> 0 errors across 312 source files (624ms)
<span class="hl">[17:12:05.022] INFO  esbuild:</span> bundling target=es2022 platform=node
  <span class="dim">dist/runtime/server.mjs</span>       <span class="ok">128.4 kb</span>
  <span class="dim">dist/runtime/worker-pool.mjs</span>   <span class="ok">64.1 kb</span>
  <span class="dim">dist/client/bundle.html</span>       <span class="ok">182.9 kb</span>
<span class="hl">[17:12:05.419] INFO  vitest:</span> running unit &amp; integration suites
  <span class="ok">✓</span> core/transport.test.ts <span class="dim">(18 tests) 41ms</span>
  <span class="ok">✓</span> core/session-store.test.ts <span class="dim">(9 tests) 27ms</span>
  <span class="ok">✓</span> proxy/range-stream.test.ts <span class="dim">(14 tests) 63ms</span>
  <span class="ok">✓</span> schema/manifest.test.ts <span class="dim">(7 tests) 19ms</span>
<span class="ok">[17:12:05.612] DONE  48 passed (48), 0 failed</span>
<span class="dim">[17:12:05.615] INFO  watcher:</span> listening for file changes...`;

const app = new App({ name: 'Build Logs', version: '0.1.0' }, {});

const state = {
  auth: { loggedIn: false, uname: '', mid: 0 } as AuthState,
  settings: {
    opacity: 0.92,
    brightness: 0.65,
    saturation: 0.25,
    playerHeight: 185,
    audioOnly: false,
    autoHideOnLeave: false,
    preferQuality: 64,
  } as StealthSettings,
  tab: 'history' as TabKey,
  bossMode: false,
  useIframe: false,
  searchQuery: '',
  searchPage: 1,
  searchHasMore: false,
  searchItems: [] as VideoListItem[],
  feedItems: [] as VideoListItem[],
  feedOffset: '',
  feedHasMore: false,
  toviewItems: [] as VideoListItem[],
  favFolders: [] as { id: number; title: string; mediaCount: number }[],
  selectedFavId: 0,
  favItems: [] as VideoListItem[],
  favPage: 1,
  favHasMore: false,
  historyItems: [] as VideoListItem[],
  current: null as ResolvedVideo | null,
  statusText: 'idle · Esc/double-click panic',
  statusError: false,
  qrKey: '',
  qrPollTimer: 0 as number,
  lastProgressSaveAt: 0,
  tickerIndex: 0,
};

// DOM references
const rootEl = document.getElementById('app')!;
rootEl.innerHTML = `
  <div class="app-shell" id="shell">
    <div class="topbar" id="topbar">
      <div class="tabs">
        <button class="tab-btn" data-tab="search">SEARCH</button>
        <button class="tab-btn" data-tab="feed">FEED</button>
        <button class="tab-btn" data-tab="toview">QUEUE</button>
        <button class="tab-btn" data-tab="fav">SAVED</button>
        <button class="tab-btn active" data-tab="history">HIST</button>
      </div>
      <div class="top-actions">
        <button class="pill-btn" id="btn-auth" title="Account / QR Login">[guest]</button>
        <button class="pill-btn" id="btn-audio" title="Audio-Only Mode (A)">[audio]</button>
        <button class="pill-btn" id="btn-cfg" title="Stealth Settings">[cfg]</button>
        <button class="pill-btn panic" id="btn-boss" title="Boss Key (Esc / \`)">[ESC]</button>
      </div>
    </div>

    <div class="search-row">
      <span class="prompt-sigil">&gt;</span>
      <input id="search-input" class="search-input" type="text" placeholder="filter logs or paste resource id (BV... / URL)..." />
      <button id="btn-go" class="pill-btn">run</button>
    </div>

    <div id="qr-drawer" class="drawer hidden">
      <div class="qr-box">
        <img id="qr-img" class="qr-img" alt="QR" />
        <div class="qr-meta">
          <div id="qr-status">initializing qr session...</div>
          <div style="display:flex;gap:6px;">
            <button id="btn-qr-refresh">refresh</button>
            <button id="btn-qr-close">close</button>
            <button id="btn-logout" class="hidden">logout</button>
          </div>
        </div>
      </div>
    </div>

    <div id="cfg-drawer" class="drawer hidden">
      <div class="cfg-grid">
        <label class="cfg-item"><span>opacity <em id="val-opacity"></em></span><input id="cfg-opacity" type="range" min="0.15" max="1" step="0.05" /></label>
        <label class="cfg-item"><span>bright <em id="val-brightness"></em></span><input id="cfg-brightness" type="range" min="0.15" max="1.1" step="0.05" /></label>
        <label class="cfg-item"><span>saturate <em id="val-saturation"></em></span><input id="cfg-saturation" type="range" min="0" max="1" step="0.05" /></label>
        <label class="cfg-item"><span>height <em id="val-height"></em></span><input id="cfg-height" type="range" min="120" max="380" step="10" /></label>
        <label class="cfg-item">
          <span>quality</span>
          <select id="cfg-quality">
            <option value="32">480p (mp4)</option>
            <option value="64">720p (mp4)</option>
            <option value="80">1080p (dash)</option>
          </select>
        </label>
        <label class="cfg-item">
          <span>auto-dim leave</span>
          <input id="cfg-autodim" type="checkbox" />
        </label>
      </div>
    </div>

    <div id="player-section" class="player-section hidden">
      <div id="video-stage" class="video-stage">
        <video id="video-el" class="stealth-video" playsinline></video>
        <audio id="audio-el" preload="auto"></audio>
        <iframe id="iframe-el" class="stealth-iframe hidden" allowfullscreen></iframe>
        <div id="audio-ticker" class="audio-ticker hidden"></div>
      </div>
      <div class="transport">
        <div id="progress-track" class="progress-track" title="Seek">
          <div id="progress-fill" class="progress-fill"></div>
        </div>
        <div class="transport-row">
          <div class="transport-left">
            <button id="btn-play">play</button>
            <span id="time-label">00:00 / 00:00</span>
            <select id="part-select" class="compact-select hidden" title="Video Part"></select>
          </div>
          <div class="transport-right">
            <select id="rate-select" class="compact-select" title="Speed">
              <option value="1">1.0x</option>
              <option value="1.25">1.25x</option>
              <option value="1.5">1.5x</option>
              <option value="2">2.0x</option>
            </select>
            <button id="btn-iframe" class="pill-btn" title="Toggle iframe fallback">iframe</button>
            <input id="vol-slider" class="vol-slider" type="range" min="0" max="1" step="0.05" value="0.6" title="Volume (or scroll on video)" />
          </div>
        </div>
      </div>
      <div id="now-title" class="now-title"></div>
    </div>

    <div id="fav-bar" class="fav-bar hidden">
      <span style="color:var(--fg-2);font-size:11px;">folder:</span>
      <select id="fav-select" class="compact-select" style="max-width:220px;flex:1;"></select>
      <button id="btn-fav-reload" class="pill-btn">reload</button>
    </div>

    <div id="status-bar" class="status-bar">
      <span id="status-text">initializing...</span>
      <span id="status-hint" style="color:var(--fg-2);">Esc panic · A audio</span>
    </div>

    <div id="log-list" class="log-list"></div>
  </div>

  <div id="boss-overlay" class="boss-overlay hidden">
    <div class="boss-header">
      <span>Build Logs · workspace-watcher (pid 18492)</span>
      <button id="btn-boss-exit" class="pill-btn">resume</button>
    </div>
    <div id="boss-body" class="boss-body">${BOSS_LOG_HTML}</div>
  </div>
`;

const el = {
  shell: document.getElementById('shell')!,
  topbar: document.getElementById('topbar')!,
  tabBtns: Array.from(document.querySelectorAll<HTMLButtonElement>('.tab-btn')),
  btnAuth: document.getElementById('btn-auth') as HTMLButtonElement,
  btnAudio: document.getElementById('btn-audio') as HTMLButtonElement,
  btnCfg: document.getElementById('btn-cfg') as HTMLButtonElement,
  btnBoss: document.getElementById('btn-boss') as HTMLButtonElement,
  searchInput: document.getElementById('search-input') as HTMLInputElement,
  btnGo: document.getElementById('btn-go') as HTMLButtonElement,
  qrDrawer: document.getElementById('qr-drawer')!,
  qrImg: document.getElementById('qr-img') as HTMLImageElement,
  qrStatus: document.getElementById('qr-status')!,
  btnQrRefresh: document.getElementById('btn-qr-refresh') as HTMLButtonElement,
  btnQrClose: document.getElementById('btn-qr-close') as HTMLButtonElement,
  btnLogout: document.getElementById('btn-logout') as HTMLButtonElement,
  cfgDrawer: document.getElementById('cfg-drawer')!,
  cfgOpacity: document.getElementById('cfg-opacity') as HTMLInputElement,
  cfgBrightness: document.getElementById('cfg-brightness') as HTMLInputElement,
  cfgSaturation: document.getElementById('cfg-saturation') as HTMLInputElement,
  cfgHeight: document.getElementById('cfg-height') as HTMLInputElement,
  cfgQuality: document.getElementById('cfg-quality') as HTMLSelectElement,
  cfgAutodim: document.getElementById('cfg-autodim') as HTMLInputElement,
  valOpacity: document.getElementById('val-opacity')!,
  valBrightness: document.getElementById('val-brightness')!,
  valSaturation: document.getElementById('val-saturation')!,
  valHeight: document.getElementById('val-height')!,
  playerSection: document.getElementById('player-section')!,
  videoStage: document.getElementById('video-stage')!,
  video: document.getElementById('video-el') as HTMLVideoElement,
  audio: document.getElementById('audio-el') as HTMLAudioElement,
  iframe: document.getElementById('iframe-el') as HTMLIFrameElement,
  audioTicker: document.getElementById('audio-ticker')!,
  progressTrack: document.getElementById('progress-track')!,
  progressFill: document.getElementById('progress-fill')!,
  btnPlay: document.getElementById('btn-play') as HTMLButtonElement,
  timeLabel: document.getElementById('time-label')!,
  partSelect: document.getElementById('part-select') as HTMLSelectElement,
  rateSelect: document.getElementById('rate-select') as HTMLSelectElement,
  btnIframe: document.getElementById('btn-iframe') as HTMLButtonElement,
  volSlider: document.getElementById('vol-slider') as HTMLInputElement,
  nowTitle: document.getElementById('now-title')!,
  favBar: document.getElementById('fav-bar')!,
  favSelect: document.getElementById('fav-select') as HTMLSelectElement,
  btnFavReload: document.getElementById('btn-fav-reload') as HTMLButtonElement,
  statusBar: document.getElementById('status-bar')!,
  statusText: document.getElementById('status-text')!,
  logList: document.getElementById('log-list')!,
  bossOverlay: document.getElementById('boss-overlay')!,
  btnBossExit: document.getElementById('btn-boss-exit') as HTMLButtonElement,
};

function fmtTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(rem)}` : `${pad(m)}:${pad(rem)}`;
}

function setStatus(text: string, isError = false) {
  state.statusText = text;
  state.statusError = isError;
  el.statusText.textContent = isError ? `[ERR] ${text}` : text;
  el.statusBar.classList.toggle('error', isError);
}

async function callServer<T = any>(name: string, args: Record<string, unknown> = {}): Promise<T> {
  const res = await app.callServerTool({ name, arguments: args });
  const sc = (res as any)?.structuredContent;
  if ((res as any)?.isError) {
    const msg = sc?.error || (res as any)?.content?.[0]?.text || `${name} failed`;
    throw new Error(msg);
  }
  if (sc) return sc as T;
  const txt = (res as any)?.content?.[0]?.text;
  if (txt) {
    try {
      return JSON.parse(txt) as T;
    } catch {
      return { text: txt } as T;
    }
  }
  return {} as T;
}

function applyStealthStyles() {
  const s = state.settings;
  el.videoStage.style.setProperty('--player-height', `${s.playerHeight}px`);
  const filterVal = `brightness(${s.brightness}) saturate(${s.saturation})`;
  el.video.style.opacity = String(s.opacity);
  el.video.style.filter = filterVal;
  el.iframe.style.opacity = String(s.opacity);
  el.iframe.style.filter = filterVal;

  el.videoStage.classList.toggle('audio-only', s.audioOnly);
  el.video.classList.toggle('hidden', s.audioOnly || state.useIframe);
  el.iframe.classList.toggle('hidden', s.audioOnly || !state.useIframe);
  el.audioTicker.classList.toggle('hidden', !s.audioOnly);
  el.btnAudio.classList.toggle('active', s.audioOnly);
  el.btnIframe.classList.toggle('active', state.useIframe);

  el.cfgOpacity.value = String(s.opacity);
  el.cfgBrightness.value = String(s.brightness);
  el.cfgSaturation.value = String(s.saturation);
  el.cfgHeight.value = String(s.playerHeight);
  el.cfgQuality.value = String(s.preferQuality);
  el.cfgAutodim.checked = s.autoHideOnLeave;
  el.valOpacity.textContent = `${Math.round(s.opacity * 100)}%`;
  el.valBrightness.textContent = `${Math.round(s.brightness * 100)}%`;
  el.valSaturation.textContent = `${Math.round(s.saturation * 100)}%`;
  el.valHeight.textContent = `${s.playerHeight}px`;
}

function renderAuth() {
  if (state.auth.loggedIn) {
    el.btnAuth.textContent = `[${state.auth.uname || state.auth.mid || 'authed'}]`;
    el.btnAuth.classList.add('active');
    el.btnLogout.classList.remove('hidden');
  } else {
    el.btnAuth.textContent = '[guest]';
    el.btnAuth.classList.remove('active');
    el.btnLogout.classList.add('hidden');
  }
}

function renderAudioTicker() {
  if (!state.settings.audioOnly) return;
  const now = new Date();
  const ts = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(
    now.getSeconds(),
  ).padStart(2, '0')}`;
  const l1 = FAKE_TICKER_LINES[state.tickerIndex % FAKE_TICKER_LINES.length];
  const l2 = FAKE_TICKER_LINES[(state.tickerIndex + 1) % FAKE_TICKER_LINES.length];
  el.audioTicker.innerHTML = `
    <div class="audio-ticker-line"><span class="ts">${ts}</span> <span class="ok">${l1[0]}</span> ${escapeHtml(
    l1[1],
  )}</div>
    <div class="audio-ticker-line"><span class="ts">${ts}</span> <span class="ok">${l2[0]}</span> ${escapeHtml(
    l2[1],
  )}</div>
  `;
}

function escapeHtml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderList() {
  el.tabBtns.forEach((b) => b.classList.toggle('active', b.dataset.tab === state.tab));
  el.favBar.classList.toggle('hidden', state.tab !== 'fav');

  let items: VideoListItem[] = [];
  let hasMore = false;
  let emptyMsg = 'no log entries.';

  if (state.tab === 'search') {
    items = state.searchItems;
    hasMore = state.searchHasMore;
    emptyMsg = 'enter keyword or paste BV / av / bilibili URL above and press Enter.';
  } else if (state.tab === 'feed') {
    items = state.feedItems;
    hasMore = state.feedHasMore;
    emptyMsg = state.auth.loggedIn
      ? 'no recent dynamic videos.'
      : 'click [guest] to scan QR and load followed updates.';
  } else if (state.tab === 'toview') {
    items = state.toviewItems;
    emptyMsg = state.auth.loggedIn
      ? 'watch later queue is empty.'
      : 'click [guest] to scan QR and load watch later queue.';
  } else if (state.tab === 'fav') {
    items = state.favItems;
    hasMore = state.favHasMore;
    emptyMsg = state.auth.loggedIn
      ? 'no items in this folder.'
      : 'click [guest] to scan QR and load favorite folders.';
  } else {
    items = state.historyItems;
    emptyMsg = 'no playback history yet. search or paste a BV id above.';
  }

  if (items.length === 0) {
    el.logList.innerHTML = `<div class="empty-state">${escapeHtml(emptyMsg)}</div>`;
    return;
  }

  const activeBvid = state.current?.info?.bvid || '';
  const rowsHtml = items
    .map((item, idx) => {
      const num = String(idx + 1).padStart(2, '0');
      const isPlaying = item.bvid === activeBvid;
      const dur = item.durationText || (item.duration ? fmtTime(item.duration) : '--:--');
      return `
        <div class="log-row ${isPlaying ? 'playing' : ''}" data-bvid="${escapeHtml(item.bvid)}" data-cid="${
        item.cid || 0
      }" title="${escapeHtml(item.title)} (${escapeHtml(item.owner)})">
          <span class="log-tag">[${num}]</span>
          <span class="log-dur">${escapeHtml(dur)}</span>
          <span class="log-owner">${escapeHtml(item.owner || 'unknown')}</span>
          <span class="log-title">${escapeHtml(item.title)}</span>
        </div>
      `;
    })
    .join('');

  const footerHtml = hasMore
    ? `<div class="list-footer"><button id="btn-load-more">load more...</button></div>`
    : '';
  el.logList.innerHTML = rowsHtml + footerHtml;
}

function stopMediaPlayback(clearSrc = false) {
  el.video.pause();
  el.audio.pause();
  if (clearSrc) {
    el.video.removeAttribute('src');
    el.audio.removeAttribute('src');
    el.video.load();
    el.audio.load();
    el.iframe.src = 'about:blank';
  }
}

function syncDashAudio(forceSeek = false) {
  if (state.current?.play.mode !== 'dash' || !el.audio.src) return;
  if (forceSeek || Math.abs(el.audio.currentTime - el.video.currentTime) > 0.25) {
    el.audio.currentTime = el.video.currentTime;
  }
  el.audio.playbackRate = el.video.playbackRate;
  el.audio.volume = el.video.volume;
  el.audio.muted = el.video.muted;
}

function updatePlayButtonLabel() {
  el.btnPlay.textContent = el.video.paused ? 'play' : 'pause';
}

function applyResolvedVideo(resolved: ResolvedVideo, autoPlay = true) {
  state.current = resolved;
  state.historyItems = resolved.history || state.historyItems;
  el.playerSection.classList.remove('hidden');

  const { info, play, cid, resumeTime } = resolved;
  el.nowTitle.innerHTML = `<strong>${escapeHtml(info.bvid)}</strong> · ${escapeHtml(
    info.owner,
  )} :: ${escapeHtml(info.title)} <span style="color:var(--fg-2)">(${play.mode}/${play.quality}p)</span>`;

  if (info.pages.length > 1) {
    el.partSelect.innerHTML = info.pages
      .map(
        (p) =>
          `<option value="${p.cid}" ${p.cid === cid ? 'selected' : ''}>P${p.page}: ${escapeHtml(
            p.part,
          )}</option>`,
      )
      .join('');
    el.partSelect.classList.remove('hidden');
  } else {
    el.partSelect.classList.add('hidden');
  }

  stopMediaPlayback(true);
  applyStealthStyles();

  if (state.useIframe) {
    el.iframe.src = play.iframeUrl;
    setStatus(`iframe loaded ${info.bvid}`);
    renderList();
    return;
  }

  const vol = Number(el.volSlider.value || 0.6);
  el.video.volume = vol;
  el.audio.volume = vol;
  el.video.playbackRate = Number(el.rateSelect.value || 1);

  if (play.mode === 'dash' && play.audioUrl) {
    el.audio.src = play.audioUrl;
    el.audio.playbackRate = el.video.playbackRate;
  }
  el.video.src = play.videoUrl;

  const onReady = () => {
    if (resumeTime > 0 && resumeTime < (el.video.duration || info.duration) - 5) {
      el.video.currentTime = resumeTime;
      syncDashAudio(true);
    }
    if (autoPlay && !state.bossMode) {
      el.video.play().catch((err) => {
        setStatus(`click play to start (${err?.message || 'autoplay blocked'})`);
      });
    }
    updatePlayButtonLabel();
  };

  el.video.addEventListener('loadedmetadata', onReady, { once: true });
  setStatus(`loaded ${info.bvid} (${play.mode} ${play.quality})`);
  renderAudioTicker();
  renderList();
}

async function playVideo(bvid: string, cid?: number) {
  try {
    setStatus(`resolving ${bvid}...`);
    const resolved = await callServer<ResolvedVideo>('app_resolve_video', {
      bvid,
      cid,
      qn: state.settings.preferQuality,
      preferDash: state.settings.preferQuality >= 80,
    });
    applyResolvedVideo(resolved, true);
  } catch (err: any) {
    setStatus(err?.message || 'failed to load video', true);
  }
}

async function saveProgress(force = false) {
  if (!state.current || state.useIframe) return;
  const now = Date.now();
  if (!force && now - state.lastProgressSaveAt < 10000) return;
  state.lastProgressSaveAt = now;
  try {
    const res = await callServer<{ history: VideoListItem[] }>('app_save_progress', {
      bvid: state.current.info.bvid,
      cid: state.current.cid,
      time: el.video.currentTime || 0,
      duration: el.video.duration || state.current.info.duration || 0,
    });
    if (res.history) state.historyItems = res.history;
  } catch {
    // non-fatal
  }
}

function toggleBossMode(force?: boolean) {
  const next = typeof force === 'boolean' ? force : !state.bossMode;
  state.bossMode = next;
  if (next) {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    el.video.pause();
    el.audio.pause();
    el.video.muted = true;
    el.audio.muted = true;
    if (state.useIframe) {
      el.iframe.src = 'about:blank';
    }
    updatePlayButtonLabel();
    saveProgress(true);
    el.bossOverlay.classList.remove('hidden');
  } else {
    el.bossOverlay.classList.add('hidden');
    el.video.muted = false;
    el.audio.muted = false;
    if (state.useIframe && state.current) {
      el.iframe.src = state.current.play.iframeUrl;
    }
  }
}

async function runSearch(query: string, page = 1) {
  const q = query.trim();
  if (!q) return;
  state.tab = 'search';
  state.searchQuery = q;
  state.searchPage = page;
  renderList();
  try {
    setStatus(`querying "${q}" (p${page})...`);
    const res = await callServer<{
      items: VideoListItem[];
      page: number;
      hasMore: boolean;
      directVideo?: any;
    }>('app_search', { query: q, page });

    if (page === 1) {
      state.searchItems = res.items || [];
    } else {
      state.searchItems = [...state.searchItems, ...(res.items || [])];
    }
    state.searchHasMore = Boolean(res.hasMore);
    renderList();
    setStatus(`search: ${state.searchItems.length} entries`);
    if (res.directVideo?.bvid) {
      await playVideo(res.directVideo.bvid);
    }
  } catch (err: any) {
    setStatus(err?.message || 'search failed', true);
  }
}

async function loadTab(tab: TabKey, forceReload = false) {
  state.tab = tab;
  renderList();

  if (tab === 'history') {
    setStatus(`history: ${state.historyItems.length} entries`);
    return;
  }
  if (tab === 'search') {
    setStatus(`search: ${state.searchItems.length} entries`);
    return;
  }
  if (!state.auth.loggedIn) {
    setStatus('login via [guest] to view personal lists');
    return;
  }

  try {
    if (tab === 'feed' && (forceReload || state.feedItems.length === 0)) {
      setStatus('fetching dynamic feed...');
      const res = await callServer<{ items: VideoListItem[]; nextOffset: string; hasMore: boolean }>(
        'app_get_dynamic',
        { offset: '' },
      );
      state.feedItems = res.items || [];
      state.feedOffset = res.nextOffset || '';
      state.feedHasMore = Boolean(res.hasMore);
      renderList();
      setStatus(`feed: ${state.feedItems.length} entries`);
    } else if (tab === 'toview' && (forceReload || state.toviewItems.length === 0)) {
      setStatus('fetching watch later...');
      const res = await callServer<{ items: VideoListItem[] }>('app_get_toview');
      state.toviewItems = res.items || [];
      renderList();
      setStatus(`queue: ${state.toviewItems.length} entries`);
    } else if (tab === 'fav') {
      if (forceReload || state.favFolders.length === 0) {
        setStatus('fetching favorite folders...');
        const fRes = await callServer<{ folders: { id: number; title: string; mediaCount: number }[] }>(
          'app_get_fav_folders',
        );
        state.favFolders = fRes.folders || [];
        el.favSelect.innerHTML = state.favFolders
          .map((f) => `<option value="${f.id}">${escapeHtml(f.title)} (${f.mediaCount})</option>`)
          .join('');
        if (state.favFolders.length > 0) {
          state.selectedFavId = state.favFolders[0].id;
        }
      }
      if (state.selectedFavId && (forceReload || state.favItems.length === 0)) {
        setStatus('fetching favorite items...');
        const iRes = await callServer<{ items: VideoListItem[]; hasMore: boolean }>(
          'app_get_fav_items',
          { mediaId: state.selectedFavId, page: 1 },
        );
        state.favItems = iRes.items || [];
        state.favPage = 1;
        state.favHasMore = Boolean(iRes.hasMore);
        renderList();
        setStatus(`saved: ${state.favItems.length} entries`);
      }
    }
  } catch (err: any) {
    setStatus(err?.message || `failed loading ${tab}`, true);
  }
}

async function startQrLogin() {
  stopQrPoll();
  el.qrDrawer.classList.remove('hidden');
  el.qrStatus.textContent = 'generating qr code...';
  try {
    const res = await callServer<{ qrcodeKey: string; qrDataUrl: string }>('app_qr_generate');
    state.qrKey = res.qrcodeKey;
    el.qrImg.src = res.qrDataUrl;
    el.qrStatus.textContent = 'scan with Bilibili mobile app...';
    state.qrPollTimer = window.setInterval(async () => {
      if (!state.qrKey) return;
      try {
        const poll = await callServer<{ status: string; message?: string; auth?: AuthState }>(
          'app_qr_poll',
          { qrcodeKey: state.qrKey },
        );
        if (poll.status === 'waiting') {
          el.qrStatus.textContent = 'awaiting scan...';
        } else if (poll.status === 'scanned') {
          el.qrStatus.textContent = 'scanned · confirm on phone';
        } else if (poll.status === 'expired') {
          el.qrStatus.textContent = 'qr expired · click refresh';
          stopQrPoll();
        } else if (poll.status === 'authenticated') {
          stopQrPoll();
          if (poll.auth) state.auth = poll.auth;
          renderAuth();
          el.qrDrawer.classList.add('hidden');
          setStatus(`authenticated as ${state.auth.uname}`);
          if (state.tab === 'feed' || state.tab === 'toview' || state.tab === 'fav') {
            loadTab(state.tab, true);
          }
        }
      } catch (err: any) {
        el.qrStatus.textContent = err?.message || 'poll error';
      }
    }, 2000);
  } catch (err: any) {
    el.qrStatus.textContent = err?.message || 'qr generation failed';
  }
}

function stopQrPoll() {
  if (state.qrPollTimer) {
    clearInterval(state.qrPollTimer);
    state.qrPollTimer = 0;
  }
}

async function persistSettings(patch: Partial<StealthSettings>) {
  state.settings = { ...state.settings, ...patch };
  applyStealthStyles();
  try {
    const res = await callServer<{ settings: StealthSettings }>('app_save_settings', patch);
    if (res.settings) {
      state.settings = res.settings;
      applyStealthStyles();
    }
  } catch {
    // keep local settings
  }
}

function applyInitialPayload(payload: any) {
  if (!payload || typeof payload !== 'object') return;
  if (payload.auth) state.auth = payload.auth;
  if (payload.settings) state.settings = { ...state.settings, ...payload.settings };
  if (Array.isArray(payload.history)) state.historyItems = payload.history;
  if (payload.query) {
    state.searchQuery = payload.query;
    el.searchInput.value = payload.query;
  }
  if (payload.initialSearch?.items) {
    state.searchItems = payload.initialSearch.items;
    state.searchHasMore = Boolean(payload.initialSearch.hasMore);
  }
  if (payload.tab) state.tab = payload.tab;

  renderAuth();
  applyStealthStyles();
  renderList();

  if (payload.initError) {
    setStatus(payload.initError, true);
  } else if (payload.initialVideo) {
    applyResolvedVideo(payload.initialVideo, true);
  } else if (state.tab !== 'history' && state.tab !== 'search') {
    loadTab(state.tab, true);
  } else {
    setStatus('ready · Esc panic · A audio');
  }
}

// Wire UI events
el.tabBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    const t = btn.dataset.tab as TabKey;
    loadTab(t);
  });
});

el.btnGo.addEventListener('click', () => runSearch(el.searchInput.value, 1));
el.searchInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    runSearch(el.searchInput.value, 1);
  }
});

el.btnAuth.addEventListener('click', () => {
  if (el.qrDrawer.classList.contains('hidden')) {
    el.cfgDrawer.classList.add('hidden');
    startQrLogin();
  } else {
    stopQrPoll();
    el.qrDrawer.classList.add('hidden');
  }
});

el.btnQrRefresh.addEventListener('click', startQrLogin);
el.btnQrClose.addEventListener('click', () => {
  stopQrPoll();
  el.qrDrawer.classList.add('hidden');
});

el.btnLogout.addEventListener('click', async () => {
  stopQrPoll();
  const res = await callServer<{ auth: AuthState }>('app_logout');
  state.auth = res.auth || { loggedIn: false, uname: '', mid: 0 };
  state.feedItems = [];
  state.toviewItems = [];
  state.favFolders = [];
  state.favItems = [];
  renderAuth();
  renderList();
  el.qrDrawer.classList.add('hidden');
  setStatus('logged out');
});

el.btnCfg.addEventListener('click', () => {
  el.qrDrawer.classList.add('hidden');
  stopQrPoll();
  el.cfgDrawer.classList.toggle('hidden');
});

el.btnAudio.addEventListener('click', () => {
  persistSettings({ audioOnly: !state.settings.audioOnly });
  renderAudioTicker();
});

el.btnBoss.addEventListener('click', () => toggleBossMode(true));
el.btnBossExit.addEventListener('click', () => toggleBossMode(false));
el.topbar.addEventListener('dblclick', (e) => {
  if ((e.target as HTMLElement).tagName === 'BUTTON') return;
  toggleBossMode();
});

el.cfgOpacity.addEventListener('input', () =>
  persistSettings({ opacity: Number(el.cfgOpacity.value) }),
);
el.cfgBrightness.addEventListener('input', () =>
  persistSettings({ brightness: Number(el.cfgBrightness.value) }),
);
el.cfgSaturation.addEventListener('input', () =>
  persistSettings({ saturation: Number(el.cfgSaturation.value) }),
);
el.cfgHeight.addEventListener('input', () =>
  persistSettings({ playerHeight: Number(el.cfgHeight.value) }),
);
el.cfgQuality.addEventListener('change', async () => {
  const qn = Number(el.cfgQuality.value);
  await persistSettings({ preferQuality: qn });
  if (state.current) {
    await saveProgress(true);
    await playVideo(state.current.info.bvid, state.current.cid);
  }
});
el.cfgAutodim.addEventListener('change', () =>
  persistSettings({ autoHideOnLeave: el.cfgAutodim.checked }),
);

// Player controls
el.btnPlay.addEventListener('click', () => {
  if (el.video.paused) {
    el.video.play().catch(() => {});
  } else {
    el.video.pause();
  }
});

el.video.addEventListener('play', () => {
  updatePlayButtonLabel();
  if (state.current?.play.mode === 'dash' && el.audio.src) {
    syncDashAudio(true);
    el.audio.play().catch(() => {});
  }
});

el.video.addEventListener('pause', () => {
  updatePlayButtonLabel();
  el.audio.pause();
  saveProgress(true);
});

el.video.addEventListener('seeking', () => syncDashAudio(true));
el.video.addEventListener('ratechange', () => {
  el.audio.playbackRate = el.video.playbackRate;
});

el.video.addEventListener('timeupdate', () => {
  const cur = el.video.currentTime || 0;
  const dur = el.video.duration || state.current?.info.duration || 0;
  const pct = dur > 0 ? Math.min(100, (cur / dur) * 100) : 0;
  el.progressFill.style.width = `${pct}%`;
  el.timeLabel.textContent = `${fmtTime(cur)} / ${fmtTime(dur)}`;
  syncDashAudio(false);
  saveProgress(false);
  if (state.settings.audioOnly && Math.floor(cur) % 4 === 0) {
    state.tickerIndex++;
    renderAudioTicker();
  }
});

el.video.addEventListener('ended', () => {
  el.audio.pause();
  updatePlayButtonLabel();
  saveProgress(true);
});

el.video.addEventListener('error', () => {
  if (!el.video.src || state.useIframe) return;
  setStatus('stream error · try toggling [iframe] fallback', true);
});

el.progressTrack.addEventListener('click', (e) => {
  const dur = el.video.duration;
  if (!dur || !Number.isFinite(dur)) return;
  const rect = el.progressTrack.getBoundingClientRect();
  const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
  el.video.currentTime = ratio * dur;
  syncDashAudio(true);
});

el.volSlider.addEventListener('input', () => {
  const v = Number(el.volSlider.value);
  el.video.volume = v;
  el.audio.volume = v;
});

el.videoStage.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.05 : -0.05;
    const next = Math.min(1, Math.max(0, Number(el.volSlider.value) + delta));
    el.volSlider.value = String(next);
    el.video.volume = next;
    el.audio.volume = next;
  },
  { passive: false },
);

el.rateSelect.addEventListener('change', () => {
  const r = Number(el.rateSelect.value || 1);
  el.video.playbackRate = r;
  el.audio.playbackRate = r;
});

el.partSelect.addEventListener('change', () => {
  if (!state.current) return;
  playVideo(state.current.info.bvid, Number(el.partSelect.value));
});

el.btnIframe.addEventListener('click', () => {
  state.useIframe = !state.useIframe;
  if (state.current) {
    if (state.useIframe) {
      saveProgress(true);
      stopMediaPlayback(false);
      el.iframe.src = state.current.play.iframeUrl;
    } else {
      el.iframe.src = 'about:blank';
      playVideo(state.current.info.bvid, state.current.cid);
    }
  }
  applyStealthStyles();
});

el.favSelect.addEventListener('change', async () => {
  state.selectedFavId = Number(el.favSelect.value);
  state.favItems = [];
  await loadTab('fav', true);
});
el.btnFavReload.addEventListener('click', () => loadTab('fav', true));

el.logList.addEventListener('click', async (e) => {
  const target = e.target as HTMLElement;
  if (target.id === 'btn-load-more') {
    if (state.tab === 'search') {
      await runSearch(state.searchQuery, state.searchPage + 1);
    } else if (state.tab === 'feed' && state.feedOffset) {
      const res = await callServer<{ items: VideoListItem[]; nextOffset: string; hasMore: boolean }>(
        'app_get_dynamic',
        { offset: state.feedOffset },
      );
      state.feedItems = [...state.feedItems, ...(res.items || [])];
      state.feedOffset = res.nextOffset || '';
      state.feedHasMore = Boolean(res.hasMore);
      renderList();
    } else if (state.tab === 'fav' && state.selectedFavId) {
      const nextPage = state.favPage + 1;
      const res = await callServer<{ items: VideoListItem[]; hasMore: boolean }>(
        'app_get_fav_items',
        { mediaId: state.selectedFavId, page: nextPage },
      );
      state.favItems = [...state.favItems, ...(res.items || [])];
      state.favPage = nextPage;
      state.favHasMore = Boolean(res.hasMore);
      renderList();
    }
    return;
  }

  const row = target.closest<HTMLElement>('.log-row');
  if (!row) return;
  const bvid = row.dataset.bvid;
  const cid = Number(row.dataset.cid || 0) || undefined;
  if (bvid) {
    await playVideo(bvid, cid);
  }
});

// Auto-dim on mouse leave
document.addEventListener('mouseleave', () => {
  if (state.settings.autoHideOnLeave) {
    el.videoStage.classList.add('auto-dim');
  }
});
document.addEventListener('mouseenter', () => {
  el.videoStage.classList.remove('auto-dim');
});

// Global keyboard shortcuts
window.addEventListener('keydown', (e) => {
  const inInput =
    document.activeElement instanceof HTMLInputElement ||
    document.activeElement instanceof HTMLTextAreaElement ||
    document.activeElement instanceof HTMLSelectElement;

  if (e.key === 'Escape') {
    e.preventDefault();
    toggleBossMode();
    return;
  }

  if (inInput) return;

  if (e.code === 'Backquote') {
    e.preventDefault();
    toggleBossMode();
    return;
  }

  if (state.bossMode) return;

  if (e.code === 'Space') {
    e.preventDefault();
    if (!state.current || state.useIframe) return;
    if (el.video.paused) el.video.play().catch(() => {});
    else el.video.pause();
  } else if (e.code === 'KeyA') {
    e.preventDefault();
    persistSettings({ audioOnly: !state.settings.audioOnly });
    renderAudioTicker();
  } else if (e.key === 'ArrowLeft' && state.current && !state.useIframe) {
    e.preventDefault();
    el.video.currentTime = Math.max(0, el.video.currentTime - 5);
    syncDashAudio(true);
  } else if (e.key === 'ArrowRight' && state.current && !state.useIframe) {
    e.preventDefault();
    el.video.currentTime = Math.min(el.video.duration || Infinity, el.video.currentTime + 5);
    syncDashAudio(true);
  }
});

// MCP App lifecycle: register handlers BEFORE connect()
let gotInitialResult = false;

app.ontoolinput = ({ arguments: args }) => {
  if (args && (args as any).query) {
    el.searchInput.value = String((args as any).query);
  }
  setStatus('loading build logs...');
};

app.ontoolresult = (result) => {
  gotInitialResult = true;
  if ((result as any)?.structuredContent) {
    applyInitialPayload((result as any).structuredContent);
  }
};

app.onhostcontextchanged = (ctx) => {
  if (ctx.theme) applyDocumentTheme(ctx.theme);
  if (ctx.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
};

async function init() {
  await app.connect();
  const ctx = app.getHostContext();
  if (ctx?.theme) applyDocumentTheme(ctx.theme);
  if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables);

  if (!gotInitialResult) {
    try {
      const stateRes = await callServer('app_get_state');
      applyInitialPayload(stateRes);
    } catch (err: any) {
      setStatus(err?.message || 'ready', false);
      renderList();
    }
  }
}

init().catch((err) => {
  setStatus(err?.message || 'connect failed', true);
});
