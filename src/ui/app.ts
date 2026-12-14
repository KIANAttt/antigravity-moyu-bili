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

type SubtitleMode = 'bar' | 'overlay' | 'off';
type BossTheme = 'build' | 'k8s' | 'git';

interface StealthSettings {
  opacity: number;
  brightness: number;
  saturation: number;
  playerHeight: number;
  audioOnly: boolean;
  autoHideOnLeave: boolean;
  preferQuality: number;
  subtitleMode: SubtitleMode;
  subtitleFontSize: number;
  autoNext: boolean;
  volume: number;
  muted: boolean;
  syncCloudHistory: boolean;
  bossTheme: BossTheme;
}

interface VideoListItem {
  bvid: string;
  aid?: number;
  cid?: number;
  mid?: number;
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
    mid: number;
    title: string;
    owner: string;
    duration: number;
    durationText: string;
    desc?: string;
    pages: VideoPage[];
  };
  cid: number;
  resumeTime: number;
  liked?: boolean;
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

interface SubtitleTrack {
  lan: string;
  lanDoc: string;
}

interface SubtitleCue {
  from: number;
  to: number;
  content: string;
}

interface CommentSubReply {
  uname: string;
  like: number;
  message: string;
}

interface CommentItem {
  rpid: string;
  uname: string;
  mid: number;
  like: number;
  timeDesc: string;
  message: string;
  replies: CommentSubReply[];
}

type TabKey = 'rcmd' | 'search' | 'feed' | 'toview' | 'fav' | 'channel' | 'subs' | 'comments' | 'history';
type ChannelOrder = 'pubdate' | 'click' | 'stow';

const FAKE_TICKER_LINES = [
  ['[vite]', 'hmr update /src/runtime/scheduler.ts (14ms)'],
  ['[tsc]', 'incremental check passed: 0 errors, 0 warnings'],
  ['[vitest]', 'src/proxy.spec.ts (12 tests) 38ms'],
  ['[esbuild]', 'dist/worker.mjs  48.2kb  done in 21ms'],
  ['[cargo]', 'Finished dev [unoptimized + debuginfo] target(s) in 0.42s'],
  ['[lint]', 'eslint --cache: 184 files clean'],
];

const BOSS_SKINS: Record<
  BossTheme,
  { header: string; seed: string[]; stream: string[] }
> = {
  build: {
    header: 'Build Logs · workspace-watcher (pid 18492)',
    seed: [
      '<span class="dim">$ pnpm run build:watch</span>',
      '<span class="hl">INFO  workspace:</span> scanning 14 packages in workspace graph',
      '<span class="hl">INFO  tsc:</span> starting incremental compilation (tsconfig.base.json)',
      '<span class="ok">PASS  tsc:</span> 0 errors across 312 source files (624ms)',
      '<span class="hl">INFO  esbuild:</span> bundling target=es2022 platform=node',
      '  <span class="dim">dist/runtime/server.mjs</span>       <span class="ok">128.4 kb</span>',
      '  <span class="dim">dist/client/bundle.html</span>       <span class="ok">182.9 kb</span>',
      '<span class="ok">  ✓</span> core/transport.test.ts <span class="dim">(18 tests) 41ms</span>',
      '<span class="ok">  ✓</span> proxy/range-stream.test.ts <span class="dim">(14 tests) 63ms</span>',
      '<span class="ok">DONE  48 passed (48), 0 failed · watching for changes...</span>',
    ],
    stream: [
      '<span class="hl">INFO  hmr:</span> invalidated src/runtime/session.ts (11ms)',
      '<span class="ok">PASS  tsc:</span> incremental re-check 0 errors (42ms)',
      '<span class="ok">  ✓</span> integration/auth-refresh.spec.ts <span class="dim">(6 tests) 29ms</span>',
      '<span class="hl">INFO  esbuild:</span> rebuilt dist/worker.mjs <span class="ok">48.2 kb</span> in 18ms',
      '<span class="dim">INFO  cache:</span> 14/14 workspace targets hit local turbo cache',
      '<span class="ok">PASS  lint:</span> eslint --cache 0 warnings (19ms)',
    ],
  },
  k8s: {
    header: 'kubectl logs -f deploy/api-gateway -n prod-cn',
    seed: [
      '<span class="dim">$ kubectl logs -f deploy/api-gateway -n prod-cn --tail=20</span>',
      '<span class="ok">INFO</span>  pod/api-gateway-7d9f8c-xk2m9  ready=2/2  status=Running',
      '<span class="hl">HTTP</span>  GET /v1/healthz 200 1.4ms trace=9f81c20a',
      '<span class="hl">GRPC</span>  StreamMetrics 200 4.8ms peer=10.24.8.19:9090',
      '<span class="ok">SYNC</span>  configmap/routing-rules reloaded generation=412',
      '<span class="hl">POOL</span>  pg-primary connections active=12 idle=28 wait=0ms',
    ],
    stream: [
      '<span class="hl">HTTP</span>  POST /v1/events/ingest 202 3.1ms batch=64',
      '<span class="ok">PROBE</span> readiness check passed (0.9ms) cpu=14m mem=182Mi',
      '<span class="hl">CACHE</span> redis-cluster hit_ratio=0.984 p99=0.7ms',
      '<span class="dim">GC</span>    heap_live=94.2MB pause=0.41ms',
      '<span class="ok">GRPC</span>  FetchCatalogSnapshot 200 2.6ms',
    ],
  },
  git: {
    header: 'git diff --stat origin/main..HEAD',
    seed: [
      '<span class="dim">$ git status -sb &amp;&amp; git diff --unified=2</span>',
      '<span class="hl">## feat/stream-scheduler...origin/feat/stream-scheduler</span>',
      '<span class="hl">diff --git a/src/runtime/scheduler.ts b/src/runtime/scheduler.ts</span>',
      '<span class="dim">@@ -42,7 +42,9 @@ export class TaskScheduler {</span>',
      '   private readonly queue = new PriorityQueue&lt;Job&gt;();',
      '<span class="del">-  const timeoutMs = config.pollInterval ?? 5000;</span>',
      '<span class="add">+  const timeoutMs = Math.max(250, config.pollInterval ?? 1500);</span>',
      '<span class="add">+  this.metrics.recordTick(timeoutMs);</span>',
      '   return this.flushPending();',
    ],
    stream: [
      '<span class="dim">@@ -118,4 +120,6 @@ async function drainBatch() {</span>',
      '<span class="add">+  if (signal.aborted) return { drained: 0 };</span>',
      '<span class="hl">INFO  git-hooks:</span> pre-push typecheck verified (0 issues)',
      '<span class="dim"> 4 files changed, 68 insertions(+), 14 deletions(-)</span>',
      '<span class="add">+  logger.debug("scheduler backoff reset", { attempt: 0 });</span>',
    ],
  },
};

const app = new App({ name: 'Build Logs', version: '0.2.0' }, {});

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
    subtitleMode: 'bar',
    subtitleFontSize: 15,
    autoNext: false,
    volume: 0.35,
    muted: false,
    syncCloudHistory: true,
    bossTheme: 'build',
  } as StealthSettings,
  tab: 'history' as TabKey,
  bossMode: false,
  bossLines: [] as string[],
  bossTimer: 0 as number,
  bossStreamIdx: 0,
  useIframe: false,
  rcmdItems: [] as VideoListItem[],
  rcmdFreshIdx: 1,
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
  chanMid: 0,
  chanName: '',
  chanTotal: 0,
  chanOrder: 'pubdate' as ChannelOrder,
  chanKeyword: '',
  chanPage: 1,
  chanHasMore: false,
  chanItems: [] as VideoListItem[],
  historyItems: [] as VideoListItem[],
  histMode: 'cloud' as 'cloud' | 'local',
  cloudHistItems: [] as VideoListItem[],
  cloudCursor: { max: 0, viewAt: 0 },
  cloudHasMore: false,
  cloudSyncInfo: '',
  playQueue: [] as VideoListItem[],
  playQueueSource: 'history' as TabKey,
  current: null as ResolvedVideo | null,
  currentLiked: false,
  subTracks: [] as SubtitleTrack[],
  subActiveLan: '',
  subCues: [] as SubtitleCue[],
  subActiveIdx: -1,
  subFollow: true,
  subLoading: false,
  subReqSeq: 0,
  cmtAid: 0,
  cmtMode: 3 as 2 | 3,
  cmtNext: 0,
  cmtIsEnd: false,
  cmtTotal: 0,
  cmtItems: [] as CommentItem[],
  cmtLoading: false,
  canSendMessage: false,
  statusText: 'idle · Esc panic',
  statusError: false,
  qrKey: '',
  qrPollTimer: 0 as number,
  lastProgressSaveAt: 0,
  volumeSaveTimer: 0 as number,
  tickerIndex: 0,
};

const rootEl = document.getElementById('app')!;
rootEl.innerHTML = `
  <div class="app-shell" id="shell">
    <div class="topbar" id="topbar">
      <div class="tabs">
        <button class="tab-btn" data-tab="rcmd">REC</button>
        <button class="tab-btn" data-tab="search">SEARCH</button>
        <button class="tab-btn" data-tab="feed">FEED</button>
        <button class="tab-btn" data-tab="toview">QUEUE</button>
        <button class="tab-btn" data-tab="fav">SAVED</button>
        <button class="tab-btn" data-tab="channel">CHAN</button>
        <button class="tab-btn" data-tab="subs">SUBS</button>
        <button class="tab-btn" data-tab="comments">CMTS</button>
        <button class="tab-btn active" data-tab="history">HIST</button>
      </div>
      <div class="top-actions">
        <button class="pill-btn" id="btn-auth" title="Account / QR Login">[guest]</button>
        <button class="pill-btn" id="btn-cc" title="Cycle Subtitle Mode (C)">[cc:bar]</button>
        <button class="pill-btn" id="btn-audio" title="Audio-Only Mode (A)">[audio]</button>
        <button class="pill-btn" id="btn-cfg" title="Stealth Settings">[cfg]</button>
        <button class="pill-btn panic" id="btn-boss" title="Boss Key (Esc / \`)">[ESC]</button>
      </div>
    </div>

    <div class="search-row">
      <span class="prompt-sigil">&gt;</span>
      <input id="search-input" class="search-input" type="text" placeholder="keyword, BV/av/URL, or space.bilibili.com/UID..." />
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
        <label class="cfg-item"><span>volume <em id="val-volume"></em></span><input id="cfg-volume" type="range" min="0" max="1" step="0.02" /></label>
        <label class="cfg-item"><span>sub-size <em id="val-subsize"></em></span><input id="cfg-subsize" type="range" min="12" max="24" step="1" /></label>
        <label class="cfg-item">
          <span>sub-mode</span>
          <select id="cfg-submode">
            <option value="bar">subtitle bar</option>
            <option value="overlay">video overlay</option>
            <option value="off">off</option>
          </select>
        </label>
        <label class="cfg-item">
          <span>quality</span>
          <select id="cfg-quality">
            <option value="32">480p (mp4)</option>
            <option value="64">720p (mp4)</option>
            <option value="80">1080p (dash)</option>
          </select>
        </label>
        <label class="cfg-item">
          <span>boss-skin</span>
          <select id="cfg-bosstheme">
            <option value="build">Build Logs</option>
            <option value="k8s">K8s Pod Logs</option>
            <option value="git">Git Diff</option>
          </select>
        </label>
        <label class="cfg-item">
          <span>auto-dim leave</span>
          <input id="cfg-autodim" type="checkbox" />
        </label>
        <label class="cfg-item">
          <span>auto-next</span>
          <input id="cfg-autonext" type="checkbox" />
        </label>
        <label class="cfg-item">
          <span>sync-cloud</span>
          <input id="cfg-synccloud" type="checkbox" />
        </label>
      </div>
    </div>

    <div id="player-section" class="player-section hidden">
      <div id="video-stage" class="video-stage">
        <video id="video-el" class="stealth-video" playsinline></video>
        <audio id="audio-el" preload="auto"></audio>
        <iframe id="iframe-el" class="stealth-iframe hidden" allowfullscreen></iframe>
        <div id="sub-overlay" class="sub-overlay hidden">
          <div id="sub-overlay-text" class="sub-overlay-text"></div>
        </div>
        <div id="audio-ticker" class="audio-ticker hidden"></div>
      </div>

      <div id="sub-bar" class="sub-bar hidden">
        <div class="sub-size-btns">
          <button id="btn-sub-dec" class="sub-size-btn" title="Smaller subtitle">-</button>
          <button id="btn-sub-inc" class="sub-size-btn" title="Larger subtitle">+</button>
        </div>
        <div id="sub-line-prev" class="sub-line sub-line-prev"></div>
        <div id="sub-line-curr" class="sub-line-curr"></div>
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
            <button id="btn-autonext" class="pill-btn" title="Auto-play next in list">next</button>
            <button id="btn-next" class="pill-btn" title="Play Next">&gt;|</button>
          </div>
          <div class="transport-right">
            <select id="rate-select" class="compact-select" title="Speed">
              <option value="1">1.0x</option>
              <option value="1.25">1.25x</option>
              <option value="1.5">1.5x</option>
              <option value="2">2.0x</option>
            </select>
            <button id="btn-ai-sum" class="pill-btn hidden" title="Send subtitles to AI for quick summary">sum</button>
            <button id="btn-iframe" class="pill-btn" title="Toggle iframe fallback">iframe</button>
            <div class="vol-group">
              <button id="btn-mute" class="pill-btn" title="Mute / Unmute (M)">vol 35%</button>
              <input id="vol-slider" class="vol-slider" type="range" min="0" max="1" step="0.02" value="0.35" title="Volume (↑ / ↓ or wheel)" />
            </div>
          </div>
        </div>
      </div>
      <div class="now-title-bar">
        <div id="now-title" class="now-title"></div>
        <div class="title-actions">
          <button id="btn-like" class="pill-btn title-act-btn hidden" title="Like video">like</button>
          <button id="btn-toview" class="pill-btn title-act-btn hidden" title="Add to Watch Later">+q</button>
          <button id="btn-close-player" class="pill-btn close-player-btn" title="Close player &amp; clear resume">×</button>
        </div>
      </div>
    </div>

    <div id="rec-bar" class="subpanel-bar hidden">
      <span style="color:var(--fg-2);flex:1;">homepage recommended feed</span>
      <button id="btn-rec-refresh" class="pill-btn">refresh</button>
    </div>

    <div id="fav-bar" class="subpanel-bar hidden">
      <span style="color:var(--fg-2);">folder:</span>
      <select id="fav-select" class="compact-select" style="max-width:220px;flex:1;"></select>
      <button id="btn-fav-reload" class="pill-btn">reload</button>
    </div>

    <div id="chan-bar" class="subpanel-bar hidden">
      <span id="chan-label" class="chan-name">chan: -</span>
      <select id="chan-order" class="compact-select" title="Sort">
        <option value="pubdate">latest</option>
        <option value="click">most played</option>
        <option value="stow">most saved</option>
      </select>
      <input id="chan-filter" class="chan-filter" type="text" placeholder="filter channel..." />
      <button id="btn-chan-playall" class="pill-btn" title="Play channel from top with auto-next">▶ play all</button>
    </div>

    <div id="subs-bar" class="subpanel-bar hidden">
      <span style="color:var(--fg-2);">track:</span>
      <select id="sub-track-select" class="compact-select" style="max-width:160px;"></select>
      <span id="sub-count" style="color:var(--fg-2);flex:1;">0 cues</span>
      <button id="btn-sub-follow" class="pill-btn active">follow</button>
    </div>

    <div id="cmts-bar" class="subpanel-bar hidden">
      <button id="btn-cmt-hot" class="pill-btn active">hot</button>
      <button id="btn-cmt-new" class="pill-btn">latest</button>
      <span id="cmt-count" style="color:var(--fg-2);flex:1;">0 comments</span>
      <button id="btn-cmt-reload" class="pill-btn">reload</button>
    </div>

    <div id="hist-bar" class="subpanel-bar hidden">
      <button id="btn-hist-cloud" class="pill-btn active" title="Synced across Web &amp; App">cloud</button>
      <button id="btn-hist-local" class="pill-btn" title="Plugin local history only">local</button>
      <button id="btn-hist-reload" class="pill-btn">reload</button>
      <span id="hist-sync-info" style="color:var(--fg-2);flex:1;text-align:right;"></span>
    </div>

    <div id="status-bar" class="status-bar">
      <span id="status-text">initializing...</span>
      <span id="status-hint" style="color:var(--fg-2);">Esc panic · C cc · M mute</span>
    </div>

    <div id="log-list" class="log-list"></div>
  </div>

  <div id="boss-overlay" class="boss-overlay hidden">
    <div class="boss-header">
      <span id="boss-title">Build Logs · workspace-watcher (pid 18492)</span>
      <div class="boss-skins">
        <button class="pill-btn boss-skin-btn" data-skin="build" title="Key 1">1:build</button>
        <button class="pill-btn boss-skin-btn" data-skin="k8s" title="Key 2">2:k8s</button>
        <button class="pill-btn boss-skin-btn" data-skin="git" title="Key 3">3:git</button>
        <button id="btn-boss-exit" class="pill-btn">resume</button>
      </div>
    </div>
    <div id="boss-body" class="boss-body"></div>
  </div>
`;

const el = {
  topbar: document.getElementById('topbar')!,
  tabBtns: Array.from(document.querySelectorAll<HTMLButtonElement>('.tab-btn')),
  btnAuth: document.getElementById('btn-auth') as HTMLButtonElement,
  btnCc: document.getElementById('btn-cc') as HTMLButtonElement,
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
  cfgVolume: document.getElementById('cfg-volume') as HTMLInputElement,
  cfgSubSize: document.getElementById('cfg-subsize') as HTMLInputElement,
  cfgSubMode: document.getElementById('cfg-submode') as HTMLSelectElement,
  cfgQuality: document.getElementById('cfg-quality') as HTMLSelectElement,
  cfgBossTheme: document.getElementById('cfg-bosstheme') as HTMLSelectElement,
  cfgAutodim: document.getElementById('cfg-autodim') as HTMLInputElement,
  cfgAutonext: document.getElementById('cfg-autonext') as HTMLInputElement,
  cfgSyncCloud: document.getElementById('cfg-synccloud') as HTMLInputElement,
  valOpacity: document.getElementById('val-opacity')!,
  valBrightness: document.getElementById('val-brightness')!,
  valSaturation: document.getElementById('val-saturation')!,
  valHeight: document.getElementById('val-height')!,
  valVolume: document.getElementById('val-volume')!,
  valSubSize: document.getElementById('val-subsize')!,
  playerSection: document.getElementById('player-section')!,
  videoStage: document.getElementById('video-stage')!,
  video: document.getElementById('video-el') as HTMLVideoElement,
  audio: document.getElementById('audio-el') as HTMLAudioElement,
  iframe: document.getElementById('iframe-el') as HTMLIFrameElement,
  subOverlay: document.getElementById('sub-overlay')!,
  subOverlayText: document.getElementById('sub-overlay-text')!,
  subBar: document.getElementById('sub-bar')!,
  btnSubDec: document.getElementById('btn-sub-dec') as HTMLButtonElement,
  btnSubInc: document.getElementById('btn-sub-inc') as HTMLButtonElement,
  subLinePrev: document.getElementById('sub-line-prev')!,
  subLineCurr: document.getElementById('sub-line-curr')!,
  audioTicker: document.getElementById('audio-ticker')!,
  progressTrack: document.getElementById('progress-track')!,
  progressFill: document.getElementById('progress-fill')!,
  btnPlay: document.getElementById('btn-play') as HTMLButtonElement,
  timeLabel: document.getElementById('time-label')!,
  partSelect: document.getElementById('part-select') as HTMLSelectElement,
  btnAutonext: document.getElementById('btn-autonext') as HTMLButtonElement,
  btnNext: document.getElementById('btn-next') as HTMLButtonElement,
  rateSelect: document.getElementById('rate-select') as HTMLSelectElement,
  btnAiSum: document.getElementById('btn-ai-sum') as HTMLButtonElement,
  btnIframe: document.getElementById('btn-iframe') as HTMLButtonElement,
  btnMute: document.getElementById('btn-mute') as HTMLButtonElement,
  volSlider: document.getElementById('vol-slider') as HTMLInputElement,
  nowTitle: document.getElementById('now-title')!,
  btnLike: document.getElementById('btn-like') as HTMLButtonElement,
  btnToview: document.getElementById('btn-toview') as HTMLButtonElement,
  btnClosePlayer: document.getElementById('btn-close-player') as HTMLButtonElement,
  recBar: document.getElementById('rec-bar')!,
  btnRecRefresh: document.getElementById('btn-rec-refresh') as HTMLButtonElement,
  favBar: document.getElementById('fav-bar')!,
  favSelect: document.getElementById('fav-select') as HTMLSelectElement,
  btnFavReload: document.getElementById('btn-fav-reload') as HTMLButtonElement,
  chanBar: document.getElementById('chan-bar')!,
  chanLabel: document.getElementById('chan-label')!,
  chanOrder: document.getElementById('chan-order') as HTMLSelectElement,
  chanFilter: document.getElementById('chan-filter') as HTMLInputElement,
  btnChanPlayAll: document.getElementById('btn-chan-playall') as HTMLButtonElement,
  subsBar: document.getElementById('subs-bar')!,
  subTrackSelect: document.getElementById('sub-track-select') as HTMLSelectElement,
  subCount: document.getElementById('sub-count')!,
  btnSubFollow: document.getElementById('btn-sub-follow') as HTMLButtonElement,
  cmtsBar: document.getElementById('cmts-bar')!,
  btnCmtHot: document.getElementById('btn-cmt-hot') as HTMLButtonElement,
  btnCmtNew: document.getElementById('btn-cmt-new') as HTMLButtonElement,
  cmtCount: document.getElementById('cmt-count')!,
  btnCmtReload: document.getElementById('btn-cmt-reload') as HTMLButtonElement,
  histBar: document.getElementById('hist-bar')!,
  btnHistCloud: document.getElementById('btn-hist-cloud') as HTMLButtonElement,
  btnHistLocal: document.getElementById('btn-hist-local') as HTMLButtonElement,
  btnHistReload: document.getElementById('btn-hist-reload') as HTMLButtonElement,
  histSyncInfo: document.getElementById('hist-sync-info')!,
  statusBar: document.getElementById('status-bar')!,
  statusText: document.getElementById('status-text')!,
  logList: document.getElementById('log-list')!,
  bossOverlay: document.getElementById('boss-overlay')!,
  bossTitle: document.getElementById('boss-title')!,
  bossBody: document.getElementById('boss-body')!,
  bossSkinBtns: Array.from(document.querySelectorAll<HTMLButtonElement>('.boss-skin-btn')),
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

function fmtCount(n: number): string {
  if (n >= 10000) return `${(n / 10000).toFixed(1)}w`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}

function nowTimestamp(): string {
  const d = new Date();
  const p = (n: number, len = 2) => String(n).padStart(len, '0');
  return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}.${p(d.getMilliseconds(), 3)}`;
}

function escapeHtml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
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

function applyVolumeToMedia() {
  const vol = Math.min(1, Math.max(0, Number(state.settings.volume ?? 0.35)));
  const effMuted = state.bossMode || Boolean(state.settings.muted);
  el.video.volume = vol;
  el.audio.volume = vol;
  el.video.muted = effMuted;
  el.audio.muted = effMuted;

  const pct = `${Math.round(vol * 100)}%`;
  el.volSlider.value = String(vol);
  el.cfgVolume.value = String(vol);
  el.valVolume.textContent = state.settings.muted ? `muted (${pct})` : pct;
  el.btnMute.textContent = state.settings.muted ? 'muted' : `vol ${pct}`;
  el.btnMute.classList.toggle('muted-state', Boolean(state.settings.muted));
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
  el.btnAutonext.classList.toggle('active', s.autoNext);

  el.btnCc.textContent = `[cc:${s.subtitleMode}]`;
  el.btnCc.classList.toggle('active', s.subtitleMode !== 'off');
  el.subLineCurr.style.fontSize = `${s.subtitleFontSize}px`;
  el.subOverlayText.style.fontSize = `${s.subtitleFontSize}px`;

  el.cfgOpacity.value = String(s.opacity);
  el.cfgBrightness.value = String(s.brightness);
  el.cfgSaturation.value = String(s.saturation);
  el.cfgHeight.value = String(s.playerHeight);
  el.cfgSubSize.value = String(s.subtitleFontSize);
  el.cfgSubMode.value = s.subtitleMode;
  el.cfgQuality.value = String(s.preferQuality);
  el.cfgBossTheme.value = s.bossTheme;
  el.cfgAutodim.checked = s.autoHideOnLeave;
  el.cfgAutonext.checked = s.autoNext;
  el.cfgSyncCloud.checked = s.syncCloudHistory;

  el.valOpacity.textContent = `${Math.round(s.opacity * 100)}%`;
  el.valBrightness.textContent = `${Math.round(s.brightness * 100)}%`;
  el.valSaturation.textContent = `${Math.round(s.saturation * 100)}%`;
  el.valHeight.textContent = `${s.playerHeight}px`;
  el.valSubSize.textContent = `${s.subtitleFontSize}px`;

  applyVolumeToMedia();
  renderActiveSubtitle();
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
  updateTitleActions();
}

function updateTitleActions() {
  const show = state.auth.loggedIn && Boolean(state.current);
  el.btnLike.classList.toggle('hidden', !show);
  el.btnToview.classList.toggle('hidden', !show);
  el.btnLike.classList.toggle('active', state.currentLiked);
  el.btnLike.textContent = state.currentLiked ? 'liked' : 'like';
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

function findCueIndex(cues: SubtitleCue[], time: number): number {
  let lo = 0;
  let hi = cues.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const c = cues[mid];
    if (time < c.from) hi = mid - 1;
    else if (time > c.to) lo = mid + 1;
    else return mid;
  }
  return -1;
}

function renderActiveSubtitle() {
  const mode = state.settings.subtitleMode;
  const hasVideo = Boolean(state.current);

  if (!hasVideo || mode !== 'bar') {
    el.subBar.classList.add('hidden');
  } else {
    el.subBar.classList.remove('hidden');
    if (state.subLoading) {
      el.subLinePrev.textContent = '';
      el.subLineCurr.innerHTML = `<span class="sub-ts">[sub]</span>loading official cc/ai track...`;
    } else if (state.subCues.length === 0) {
      el.subLinePrev.textContent = '';
      el.subLineCurr.innerHTML = `<span class="sub-ts">[sub]</span><span style="color:#7d8590;font-weight:400;">no official cc/ai subtitle for this video</span>`;
    } else {
      const idx = state.subActiveIdx;
      const prevCue = idx > 0 ? state.subCues[idx - 1] : null;
      const currCue = idx >= 0 ? state.subCues[idx] : null;
      el.subLinePrev.innerHTML = prevCue
        ? `<span class="sub-ts">[${fmtTime(prevCue.from)}]</span>${escapeHtml(prevCue.content)}`
        : '&nbsp;';
      el.subLineCurr.innerHTML = currCue
        ? `<span class="sub-ts">[${fmtTime(currCue.from)}]</span>${escapeHtml(currCue.content)}`
        : `<span class="sub-ts">[--:--]</span><span style="color:#7d8590;font-weight:400;">...</span>`;
    }
  }

  const showOverlay =
    hasVideo &&
    mode === 'overlay' &&
    !state.settings.audioOnly &&
    !state.useIframe &&
    state.subActiveIdx >= 0 &&
    Boolean(state.subCues[state.subActiveIdx]?.content);

  if (showOverlay) {
    el.subOverlayText.textContent = state.subCues[state.subActiveIdx].content;
    el.subOverlay.classList.remove('hidden');
  } else {
    el.subOverlay.classList.add('hidden');
  }
}

function updateSubtitleProgress(time: number) {
  if (state.subCues.length === 0) return;
  const nextIdx = findCueIndex(state.subCues, time);
  if (nextIdx === state.subActiveIdx) return;
  state.subActiveIdx = nextIdx;
  renderActiveSubtitle();

  if (state.tab === 'subs') {
    const prevEl = el.logList.querySelector('.cue-row.active');
    if (prevEl) prevEl.classList.remove('active');
    if (nextIdx >= 0) {
      const nextEl = el.logList.querySelector<HTMLElement>(`.cue-row[data-cue-idx="${nextIdx}"]`);
      if (nextEl) {
        nextEl.classList.add('active');
        if (state.subFollow) {
          nextEl.scrollIntoView({ block: 'nearest' });
        }
      }
    }
  }
}

async function fetchSubtitlesForCurrent(lan = '') {
  if (!state.current) return;
  const seq = ++state.subReqSeq;
  const { info, cid } = state.current;
  state.subLoading = true;
  state.subTracks = [];
  state.subActiveLan = '';
  state.subCues = [];
  state.subActiveIdx = -1;
  renderActiveSubtitle();
  if (state.tab === 'subs') renderList();

  try {
    const res = await callServer<{
      tracks: SubtitleTrack[];
      activeLan: string;
      cues: SubtitleCue[];
    }>('app_get_subtitles', { bvid: info.bvid, cid, lan });
    if (seq !== state.subReqSeq) return;
    state.subLoading = false;
    state.subTracks = res.tracks || [];
    state.subActiveLan = res.activeLan || '';
    state.subCues = res.cues || [];
    state.subActiveIdx = findCueIndex(state.subCues, el.video.currentTime || 0);
    renderActiveSubtitle();
    if (state.tab === 'subs') renderList();
  } catch {
    if (seq !== state.subReqSeq) return;
    state.subLoading = false;
    state.subCues = [];
    renderActiveSubtitle();
    if (state.tab === 'subs') renderList();
  }
}

async function loadComments(append = false) {
  if (!state.current) return;
  const aid = state.current.info.aid;
  if (!append) {
    state.cmtAid = aid;
    state.cmtNext = 0;
    state.cmtItems = [];
    state.cmtIsEnd = false;
  }
  state.cmtLoading = true;
  if (state.tab === 'comments') renderList();
  try {
    setStatus('fetching comments...');
    const res = await callServer<{
      items: CommentItem[];
      next: number;
      isEnd: boolean;
      total: number;
    }>('app_get_comments', {
      aid,
      mode: state.cmtMode,
      next: append ? state.cmtNext : 0,
    });
    if (state.current?.info.aid !== aid) return;
    state.cmtLoading = false;
    state.cmtItems = append ? [...state.cmtItems, ...(res.items || [])] : res.items || [];
    state.cmtNext = Number(res.next || 0);
    state.cmtIsEnd = Boolean(res.isEnd);
    state.cmtTotal = Number(res.total || state.cmtItems.length);
    if (state.tab === 'comments') renderList();
    setStatus(`comments: ${state.cmtItems.length}/${state.cmtTotal}`);
  } catch (err: any) {
    state.cmtLoading = false;
    if (state.tab === 'comments') renderList();
    setStatus(err?.message || 'comments failed', true);
  }
}

async function loadRecommended(append = false) {
  try {
    setStatus('fetching recommended feed...');
    const res = await callServer<{ items: VideoListItem[]; freshIdx: number }>('app_get_rcmd', {
      freshIdx: state.rcmdFreshIdx,
    });
    const nextItems = res.items || [];
    state.rcmdItems = append ? [...state.rcmdItems, ...nextItems] : nextItems;
    state.rcmdFreshIdx++;
    if (state.playQueueSource === 'rcmd') {
      state.playQueue = [...state.rcmdItems];
    }
    renderList();
    setStatus(`recommended: ${state.rcmdItems.length} entries`);
  } catch (err: any) {
    setStatus(err?.message || 'recommended feed failed', true);
  }
}

function renderList() {
  el.tabBtns.forEach((b) => b.classList.toggle('active', b.dataset.tab === state.tab));
  el.recBar.classList.toggle('hidden', state.tab !== 'rcmd');
  el.favBar.classList.toggle('hidden', state.tab !== 'fav');
  el.chanBar.classList.toggle('hidden', state.tab !== 'channel');
  el.subsBar.classList.toggle('hidden', state.tab !== 'subs');
  el.cmtsBar.classList.toggle('hidden', state.tab !== 'comments');
  el.histBar.classList.toggle('hidden', state.tab !== 'history');

  if (state.tab === 'history') {
    const useCloud = state.auth.loggedIn && state.histMode === 'cloud';
    el.btnHistCloud.classList.toggle('active', useCloud);
    el.btnHistLocal.classList.toggle('active', !useCloud);
    el.btnHistCloud.disabled = !state.auth.loggedIn;
    el.histSyncInfo.textContent = !state.auth.loggedIn
      ? 'local only (login for cloud sync)'
      : state.settings.syncCloudHistory
        ? state.cloudSyncInfo || '2-way sync on'
        : 'sync-cloud off (no upload)';
  }

  if (state.tab === 'channel') {
    el.chanLabel.textContent = state.chanName
      ? `${state.chanName} (${state.chanTotal})`
      : state.chanMid
        ? `uid:${state.chanMid}`
        : 'chan: -';
    el.chanOrder.value = state.chanOrder;
  }

  if (state.tab === 'comments') {
    el.btnCmtHot.classList.toggle('active', state.cmtMode === 3);
    el.btnCmtNew.classList.toggle('active', state.cmtMode === 2);
    el.cmtCount.textContent = state.cmtLoading ? 'loading...' : `${state.cmtTotal} total`;

    if (!state.current) {
      el.logList.innerHTML = `<div class="empty-state">play a video first to read monochrome comments.</div>`;
      return;
    }
    if (state.cmtLoading && state.cmtItems.length === 0) {
      el.logList.innerHTML = `<div class="empty-state">fetching comments...</div>`;
      return;
    }
    if (state.cmtItems.length === 0) {
      el.logList.innerHTML = `<div class="empty-state">no comments available.</div>`;
      return;
    }

    const cmtsHtml = state.cmtItems
      .map((c) => {
        const subsHtml =
          c.replies.length > 0
            ? `<div class="cmt-subs">${c.replies
                .map(
                  (sub) =>
                    `<div class="cmt-sub"><span class="cmt-sub-user">${escapeHtml(
                      sub.uname,
                    )}:</span>${escapeHtml(sub.message)}</div>`,
                )
                .join('')}</div>`
            : '';
        return `
          <div class="cmt-card">
            <div class="cmt-header">
              <span class="cmt-like">+${fmtCount(c.like)}</span>
              <span class="cmt-author ${c.mid > 0 ? 'clickable' : ''}" data-mid="${c.mid}">${escapeHtml(
          c.uname,
        )}</span>
              <span>${escapeHtml(c.timeDesc)}</span>
            </div>
            <div class="cmt-msg">${escapeHtml(c.message)}</div>
            ${subsHtml}
          </div>
        `;
      })
      .join('');
    const footerHtml =
      !state.cmtIsEnd && state.cmtNext > 0
        ? `<div class="list-footer"><button id="btn-load-more">load more comments...</button></div>`
        : '';
    el.logList.innerHTML = cmtsHtml + footerHtml;
    return;
  }

  if (state.tab === 'subs') {
    el.subTrackSelect.innerHTML =
      state.subTracks.length > 0
        ? state.subTracks
            .map(
              (t) =>
                `<option value="${escapeHtml(t.lan)}" ${
                  t.lan === state.subActiveLan ? 'selected' : ''
                }>${escapeHtml(t.lanDoc)} (${escapeHtml(t.lan)})</option>`,
            )
            .join('')
        : `<option value="">none</option>`;
    el.subCount.textContent = state.subLoading ? 'loading...' : `${state.subCues.length} cues`;
    el.btnSubFollow.classList.toggle('active', state.subFollow);

    if (!state.current) {
      el.logList.innerHTML = `<div class="empty-state">play a video first to inspect its official CC / AI subtitle log.</div>`;
      return;
    }
    if (state.subLoading) {
      el.logList.innerHTML = `<div class="empty-state">fetching official CC / AI subtitle track...</div>`;
      return;
    }
    if (state.subCues.length === 0) {
      el.logList.innerHTML = `<div class="empty-state">no official CC or AI subtitle track found for ${escapeHtml(
        state.current.info.bvid,
      )}.\n(tip: log in via [guest] to unlock Bilibili AI subtitles on supported videos.)</div>`;
      return;
    }

    el.logList.innerHTML = state.subCues
      .map(
        (c, i) => `
        <div class="cue-row ${i === state.subActiveIdx ? 'active' : ''}" data-cue-idx="${i}" data-from="${
          c.from
        }">
          <span class="cue-ts">[${fmtTime(c.from)}]</span>
          <span class="cue-text">${escapeHtml(c.content)}</span>
        </div>
      `,
      )
      .join('');
    return;
  }

  let items: VideoListItem[] = [];
  let hasMore = false;
  let emptyMsg = 'no log entries.';

  if (state.tab === 'rcmd') {
    items = state.rcmdItems;
    hasMore = items.length > 0;
    emptyMsg = 'click refresh to fetch homepage recommended videos.';
  } else if (state.tab === 'search') {
    items = state.searchItems;
    hasMore = state.searchHasMore;
    emptyMsg = 'enter keyword, BV/av/URL, or space.bilibili.com/UID above and press Enter.';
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
  } else if (state.tab === 'channel') {
    items = state.chanItems;
    hasMore = state.chanHasMore;
    emptyMsg = state.chanMid
      ? 'no submitted videos matched.'
      : 'click any uploader name in a list/player, or search space.bilibili.com/UID.';
  } else {
    const useCloud = state.auth.loggedIn && state.histMode === 'cloud';
    items = useCloud ? state.cloudHistItems : state.historyItems;
    hasMore = useCloud && state.cloudHasMore;
    emptyMsg = useCloud
      ? 'no cloud watch history loaded.'
      : 'no local playback history yet. search or paste a BV id above.';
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
      const mid = Number(item.mid || 0);
      const progVal = Number(item.progress ?? 0);
      const progHtml =
        state.tab === 'history' && progVal !== 0
          ? `<span class="log-prog">${progVal < 0 ? 'done' : `@${fmtTime(progVal)}`}</span>`
          : '';
      return `
        <div class="log-row ${isPlaying ? 'playing' : ''}" data-bvid="${escapeHtml(item.bvid)}" data-cid="${
        item.cid || 0
      }" data-prog="${progVal}" title="${escapeHtml(item.title)} (${escapeHtml(item.owner)})">
          <span class="log-tag">[${num}]</span>
          <span class="log-dur">${escapeHtml(dur)}</span>
          ${progHtml}
          <span class="log-owner ${mid > 0 ? 'clickable' : ''}" data-mid="${mid}" title="${
        mid > 0 ? `open channel uid:${mid}` : ''
      }">${escapeHtml(item.owner || 'unknown')}</span>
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

function getItemsForTab(tab: TabKey): VideoListItem[] {
  switch (tab) {
    case 'rcmd':
      return state.rcmdItems;
    case 'search':
      return state.searchItems;
    case 'feed':
      return state.feedItems;
    case 'toview':
      return state.toviewItems;
    case 'fav':
      return state.favItems;
    case 'channel':
      return state.chanItems;
    case 'history':
      return state.auth.loggedIn && state.histMode === 'cloud'
        ? state.cloudHistItems
        : state.historyItems;
    default:
      return state.playQueue;
  }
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
  applyVolumeToMedia();
}

function updatePlayButtonLabel() {
  el.btnPlay.textContent = el.video.paused ? 'play' : 'pause';
}

function applyResolvedVideo(resolved: ResolvedVideo, autoPlay = true) {
  state.current = resolved;
  state.currentLiked = Boolean(resolved.liked);
  state.historyItems = resolved.history || state.historyItems;
  state.cmtAid = 0;
  state.cmtItems = [];
  state.cmtNext = 0;
  state.cmtTotal = 0;
  el.btnToview.textContent = '+q';
  el.playerSection.classList.remove('hidden');

  const { info, play, cid, resumeTime } = resolved;
  const ownerHtml =
    info.mid > 0
      ? `<button class="owner-link" data-mid="${info.mid}" title="Open uploader channel">${escapeHtml(
          info.owner,
        )}</button>`
      : escapeHtml(info.owner);
  el.nowTitle.innerHTML = `<strong>${escapeHtml(info.bvid)}</strong> · ${ownerHtml} :: ${escapeHtml(
    info.title,
  )} <span style="color:var(--fg-2)">(${play.mode}/${play.quality}p)</span>`;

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
  updateTitleActions();
  fetchSubtitlesForCurrent();
  if (state.tab === 'comments') loadComments(false);

  if (state.useIframe) {
    el.iframe.src = play.iframeUrl;
    setStatus(`iframe loaded ${info.bvid}`);
    renderList();
    return;
  }

  applyVolumeToMedia();
  el.video.playbackRate = Number(el.rateSelect.value || 1);

  if (play.mode === 'dash' && play.audioUrl) {
    el.audio.src = play.audioUrl;
    el.audio.playbackRate = el.video.playbackRate;
  }
  el.video.src = play.videoUrl;

  const onReady = () => {
    const dur = el.video.duration || info.duration || 0;
    if (resumeTime > 0 && (dur === 0 || resumeTime < dur - 5)) {
      el.video.currentTime = resumeTime;
      syncDashAudio(true);
      updateSubtitleProgress(resumeTime);
      const pct = dur > 0 ? Math.min(100, (resumeTime / dur) * 100) : 0;
      el.progressFill.style.width = `${pct}%`;
      el.timeLabel.textContent = `${fmtTime(resumeTime)} / ${fmtTime(dur)}`;
    }
    if (autoPlay && !state.bossMode) {
      el.video.play().catch((err) => {
        setStatus(`click play to start (${err?.message || 'autoplay blocked'})`);
      });
    } else if (!autoPlay) {
      setStatus(`resumed ${info.bvid} @${fmtTime(resumeTime)} (paused · Space to play)`);
    }
    updatePlayButtonLabel();
  };

  el.video.addEventListener('loadedmetadata', onReady, { once: true });
  setStatus(
    autoPlay
      ? `loaded ${info.bvid} (${play.mode} ${play.quality})`
      : `restoring ${info.bvid} @${fmtTime(resumeTime)}...`,
  );
  renderAudioTicker();
  renderList();
}

async function resumeLastPlayback(last: { bvid: string; cid?: number; progress?: number }) {
  try {
    const resolved = await callServer<ResolvedVideo>('app_resolve_video', {
      bvid: last.bvid,
      cid: last.cid || undefined,
      qn: state.settings.preferQuality,
      preferDash: state.settings.preferQuality >= 80,
      startTime: last.progress || 0,
    });
    if (state.current) return;
    applyResolvedVideo(resolved, false);
  } catch {
    // non-fatal if last video is unavailable
  }
}

async function playVideo(bvid: string, cid?: number, sourceTab?: TabKey, startTime?: number) {
  if (sourceTab && sourceTab !== 'subs' && sourceTab !== 'comments') {
    state.playQueueSource = sourceTab;
    state.playQueue = [...getItemsForTab(sourceTab)];
  }
  try {
    setStatus(`resolving ${bvid}...`);
    const resolved = await callServer<ResolvedVideo>('app_resolve_video', {
      bvid,
      cid,
      qn: state.settings.preferQuality,
      preferDash: state.settings.preferQuality >= 80,
      startTime,
    });
    applyResolvedVideo(resolved, true);
  } catch (err: any) {
    setStatus(err?.message || 'failed to load video', true);
  }
}

async function playNextInQueue() {
  if (!state.current || state.playQueue.length === 0) {
    setStatus('end of queue');
    return;
  }
  const idx = state.playQueue.findIndex((x) => x.bvid === state.current!.info.bvid);
  const nextIdx = idx >= 0 ? idx + 1 : 0;
  if (nextIdx < state.playQueue.length) {
    const nextItem = state.playQueue[nextIdx];
    await playVideo(nextItem.bvid, nextItem.cid);
    return;
  }

  if (state.playQueueSource === 'channel' && state.chanHasMore && state.chanMid) {
    const prevLen = state.chanItems.length;
    await loadChannel(state.chanMid, { page: state.chanPage + 1, append: true, switchTab: false });
    if (state.chanItems.length > prevLen) {
      state.playQueue = [...state.chanItems];
      const nextItem = state.chanItems[prevLen];
      await playVideo(nextItem.bvid, nextItem.cid);
      return;
    }
  }
  setStatus('queue finished');
}

async function loadChannel(
  mid: number,
  opts: { page?: number; append?: boolean; switchTab?: boolean } = {},
) {
  const page = opts.page ?? 1;
  const append = Boolean(opts.append);
  const switchTab = opts.switchTab ?? true;

  if (!append && state.chanMid !== mid) {
    state.chanKeyword = '';
    el.chanFilter.value = '';
    state.chanOrder = 'pubdate';
  }
  state.chanMid = mid;
  state.chanPage = page;
  if (switchTab) state.tab = 'channel';
  renderList();

  try {
    setStatus(`loading channel uid:${mid} (p${page})...`);
    const res = await callServer<{
      channel: { mid: number; name: string; total: number };
      items: VideoListItem[];
      page: number;
      hasMore: boolean;
    }>('app_get_space_videos', {
      mid,
      page,
      order: state.chanOrder,
      keyword: state.chanKeyword,
    });

    if (res.channel?.name) state.chanName = res.channel.name;
    state.chanTotal = Number(res.channel?.total ?? res.items.length);
    state.chanItems = append ? [...state.chanItems, ...(res.items || [])] : res.items || [];
    state.chanHasMore = Boolean(res.hasMore);
    if (state.playQueueSource === 'channel') {
      state.playQueue = [...state.chanItems];
    }
    renderList();
    setStatus(`chan ${state.chanName}: ${state.chanItems.length}/${state.chanTotal}`);
  } catch (err: any) {
    setStatus(err?.message || 'channel load failed', true);
  }
}

async function loadCloudHistory(append = false) {
  if (!state.auth.loggedIn) return;
  try {
    setStatus('fetching cloud history...');
    const res = await callServer<{
      items: VideoListItem[];
      cursor: { max: number; viewAt: number };
      hasMore: boolean;
    }>('app_get_cloud_history', {
      max: append ? state.cloudCursor.max : 0,
      viewAt: append ? state.cloudCursor.viewAt : 0,
    });
    state.cloudHistItems = append
      ? [...state.cloudHistItems, ...(res.items || [])]
      : res.items || [];
    state.cloudCursor = res.cursor || { max: 0, viewAt: 0 };
    state.cloudHasMore = Boolean(res.hasMore);
    renderList();
    setStatus(`cloud history: ${state.cloudHistItems.length} entries`);
  } catch (err: any) {
    setStatus(err?.message || 'cloud history failed', true);
  }
}

async function saveProgress(force = false) {
  if (!state.current || state.useIframe) return;
  const now = Date.now();
  if (!force && now - state.lastProgressSaveAt < 15000) return;
  state.lastProgressSaveAt = now;
  try {
    const res = await callServer<{ history: VideoListItem[]; cloudSynced?: boolean }>(
      'app_save_progress',
      {
        bvid: state.current.info.bvid,
        aid: state.current.info.aid,
        cid: state.current.cid,
        time: el.video.currentTime || 0,
        duration: el.video.duration || state.current.info.duration || 0,
        syncCloud: state.settings.syncCloudHistory,
      },
    );
    if (res.history) state.historyItems = res.history;
    if (res.cloudSynced) {
      const d = new Date();
      state.cloudSyncInfo = `synced ${String(d.getHours()).padStart(2, '0')}:${String(
        d.getMinutes(),
      ).padStart(2, '0')}`;
      if (state.tab === 'history') {
        el.histSyncInfo.textContent = state.cloudSyncInfo;
      }
    }
  } catch {
    // non-fatal
  }
}

function renderBossBody() {
  const linesHtml = state.bossLines.join('\n');
  el.bossBody.innerHTML = `${linesHtml}\n<span class="boss-cursor">_</span>`;
  el.bossBody.scrollTop = el.bossBody.scrollHeight;
}

function initBossSkin(theme: BossTheme) {
  const skin = BOSS_SKINS[theme] || BOSS_SKINS.build;
  el.bossTitle.textContent = skin.header;
  el.bossSkinBtns.forEach((b) => b.classList.toggle('active', b.dataset.skin === theme));
  const ts = nowTimestamp();
  state.bossLines = skin.seed.map((line) =>
    line.startsWith('<span class="dim">$') || line.startsWith('  ')
      ? line
      : `<span class="dim">[${ts}]</span> ${line}`,
  );
  state.bossStreamIdx = 0;
  renderBossBody();
}

function startBossTicker() {
  stopBossTicker();
  state.bossTimer = window.setInterval(() => {
    if (!state.bossMode) return;
    const skin = BOSS_SKINS[state.settings.bossTheme] || BOSS_SKINS.build;
    const raw = skin.stream[state.bossStreamIdx % skin.stream.length];
    state.bossStreamIdx++;
    state.bossLines.push(`<span class="dim">[${nowTimestamp()}]</span> ${raw}`);
    if (state.bossLines.length > 80) state.bossLines.shift();
    renderBossBody();
  }, 2200);
}

function stopBossTicker() {
  if (state.bossTimer) {
    clearInterval(state.bossTimer);
    state.bossTimer = 0;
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
    applyVolumeToMedia();
    if (state.useIframe) {
      el.iframe.src = 'about:blank';
    }
    updatePlayButtonLabel();
    saveProgress(true);
    initBossSkin(state.settings.bossTheme);
    el.bossOverlay.classList.remove('hidden');
    startBossTicker();
  } else {
    stopBossTicker();
    el.bossOverlay.classList.add('hidden');
    applyVolumeToMedia();
    if (state.useIframe && state.current) {
      el.iframe.src = state.current.play.iframeUrl;
    }
  }
}

async function sendAiSummary() {
  if (!state.current || !state.canSendMessage) return;
  const { info } = state.current;
  let bodyText = '';
  if (state.subCues.length > 0) {
    const lines = state.subCues.map((c) => `[${fmtTime(c.from)}] ${c.content}`);
    const joined = lines.join('\n');
    if (joined.length <= 10000) {
      bodyText = joined;
    } else {
      const step = Math.ceil(lines.length / 180);
      const sampled = lines.filter((_, i) => i % step === 0).join('\n');
      bodyText = sampled.slice(0, 10000);
    }
  } else {
    bodyText = info.desc || '(该视频暂无官方字幕，仅提供标题与简介)';
  }

  const prompt = `请帮我快速总结这个 B 站视频的核心要点${
    state.subCues.length > 0 ? '，并列出带时间戳的重点章节' : ''
  }（用简洁中文 Markdown 输出）：

标题：${info.title}
UP主：${info.owner} (${info.bvid}，时长 ${info.durationText})

${state.subCues.length > 0 ? '字幕内容：' : '简介：'}
${bodyText}`;

  try {
    el.btnAiSum.disabled = true;
    setStatus('sending transcript to AI...');
    const res = await app.sendMessage({
      role: 'user',
      content: [{ type: 'text', text: prompt }],
    });
    if (res?.isError) {
      setStatus('host rejected AI summary message', true);
    } else {
      setStatus('summary request sent to chat');
    }
  } catch (err: any) {
    setStatus(err?.message || 'AI summary failed', true);
  } finally {
    el.btnAiSum.disabled = false;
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
      spaceMid?: number;
    }>('app_search', { query: q, page });

    if (res.spaceMid) {
      await loadChannel(res.spaceMid, { page: 1, append: false, switchTab: true });
      return;
    }

    if (page === 1) {
      state.searchItems = res.items || [];
    } else {
      state.searchItems = [...state.searchItems, ...(res.items || [])];
    }
    state.searchHasMore = Boolean(res.hasMore);
    renderList();
    setStatus(`search: ${state.searchItems.length} entries`);
    if (res.directVideo?.bvid) {
      await playVideo(res.directVideo.bvid, undefined, 'search');
    }
  } catch (err: any) {
    setStatus(err?.message || 'search failed', true);
  }
}

async function loadTab(tab: TabKey, forceReload = false) {
  state.tab = tab;
  renderList();

  if (tab === 'rcmd') {
    if (forceReload || state.rcmdItems.length === 0) {
      await loadRecommended(false);
    } else {
      setStatus(`recommended: ${state.rcmdItems.length} entries`);
    }
    return;
  }
  if (tab === 'history') {
    if (state.auth.loggedIn && state.histMode === 'cloud') {
      if (forceReload || state.cloudHistItems.length === 0) {
        await loadCloudHistory(false);
      } else {
        setStatus(`cloud history: ${state.cloudHistItems.length} entries`);
      }
    } else {
      setStatus(`local history: ${state.historyItems.length} entries`);
    }
    return;
  }
  if (tab === 'search') {
    setStatus(`search: ${state.searchItems.length} entries`);
    return;
  }
  if (tab === 'subs') {
    setStatus(state.current ? `subtitles: ${state.subCues.length} cues` : 'no active video');
    return;
  }
  if (tab === 'comments') {
    if (state.current && (forceReload || state.cmtAid !== state.current.info.aid)) {
      await loadComments(false);
    } else {
      setStatus(state.current ? `comments: ${state.cmtItems.length}` : 'no active video');
    }
    return;
  }
  if (tab === 'channel') {
    if (state.chanMid && (forceReload || state.chanItems.length === 0)) {
      await loadChannel(state.chanMid, { page: 1, append: false, switchTab: true });
    }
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
          state.histMode = 'cloud';
          renderAuth();
          el.qrDrawer.classList.add('hidden');
          setStatus(`authenticated as ${state.auth.uname}`);
          if (['feed', 'toview', 'fav', 'history'].includes(state.tab)) {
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

async function persistSettings(patch: Partial<StealthSettings>, debounce = false) {
  state.settings = { ...state.settings, ...patch };
  applyStealthStyles();

  const sendSave = async () => {
    try {
      const res = await callServer<{ settings: StealthSettings }>('app_save_settings', {
        ...state.settings,
      });
      if (res.settings) {
        state.settings = res.settings;
        applyStealthStyles();
      }
    } catch {
      // keep local settings
    }
  };

  if (debounce) {
    clearTimeout(state.volumeSaveTimer);
    state.volumeSaveTimer = window.setTimeout(sendSave, 250);
  } else {
    await sendSave();
  }
}

function setVolume(nextVol: number, debounce = false) {
  const clamped = Math.min(1, Math.max(0, Math.round(nextVol * 100) / 100));
  persistSettings({ volume: clamped, muted: clamped === 0 }, debounce);
}

function stepSubtitleSize(delta: number) {
  const next = Math.min(24, Math.max(12, Number(state.settings.subtitleFontSize || 15) + delta));
  persistSettings({ subtitleFontSize: next }, true);
}

function cycleSubtitleMode() {
  const order: SubtitleMode[] = ['bar', 'overlay', 'off'];
  const idx = order.indexOf(state.settings.subtitleMode);
  const next = order[(idx + 1) % order.length];
  persistSettings({ subtitleMode: next });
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
  state.histMode = state.auth.loggedIn ? 'cloud' : 'local';

  renderAuth();
  applyStealthStyles();
  renderList();

  if (payload.initError) {
    setStatus(payload.initError, true);
  } else if (payload.initialVideo) {
    applyResolvedVideo(payload.initialVideo, true);
  } else {
    if (payload.channelMid) {
      loadChannel(Number(payload.channelMid), { page: 1, append: false, switchTab: true });
    } else if (state.tab !== 'search') {
      loadTab(state.tab, true);
    } else {
      setStatus('ready · Esc panic · C cc · M mute');
    }
    if (payload.lastPlayback?.bvid && !state.current) {
      resumeLastPlayback(payload.lastPlayback);
    }
  }
}

// Wire UI events
el.tabBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    loadTab(btn.dataset.tab as TabKey);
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
  state.cloudHistItems = [];
  state.histMode = 'local';
  renderAuth();
  renderList();
  el.qrDrawer.classList.add('hidden');
  setStatus('logged out');
});

el.btnCc.addEventListener('click', cycleSubtitleMode);
el.btnSubDec.addEventListener('click', () => stepSubtitleSize(-1));
el.btnSubInc.addEventListener('click', () => stepSubtitleSize(1));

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
el.bossSkinBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    const skin = btn.dataset.skin as BossTheme;
    persistSettings({ bossTheme: skin });
    initBossSkin(skin);
  });
});
el.topbar.addEventListener('dblclick', (e) => {
  if ((e.target as HTMLElement).tagName === 'BUTTON') return;
  toggleBossMode();
});

el.cfgOpacity.addEventListener('input', () =>
  persistSettings({ opacity: Number(el.cfgOpacity.value) }, true),
);
el.cfgBrightness.addEventListener('input', () =>
  persistSettings({ brightness: Number(el.cfgBrightness.value) }, true),
);
el.cfgSaturation.addEventListener('input', () =>
  persistSettings({ saturation: Number(el.cfgSaturation.value) }, true),
);
el.cfgHeight.addEventListener('input', () =>
  persistSettings({ playerHeight: Number(el.cfgHeight.value) }, true),
);
el.cfgVolume.addEventListener('input', () => setVolume(Number(el.cfgVolume.value), true));
el.cfgSubSize.addEventListener('input', () =>
  persistSettings({ subtitleFontSize: Number(el.cfgSubSize.value) }, true),
);
el.cfgSubMode.addEventListener('change', () =>
  persistSettings({ subtitleMode: el.cfgSubMode.value as SubtitleMode }),
);
el.cfgBossTheme.addEventListener('change', () =>
  persistSettings({ bossTheme: el.cfgBossTheme.value as BossTheme }),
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
el.cfgAutonext.addEventListener('change', () =>
  persistSettings({ autoNext: el.cfgAutonext.checked }),
);
el.cfgSyncCloud.addEventListener('change', () => {
  persistSettings({ syncCloudHistory: el.cfgSyncCloud.checked });
  if (state.tab === 'history') renderList();
});

// Tab subbars
el.btnRecRefresh.addEventListener('click', () => loadRecommended(false));

el.btnCmtHot.addEventListener('click', () => {
  state.cmtMode = 3;
  loadComments(false);
});
el.btnCmtNew.addEventListener('click', () => {
  state.cmtMode = 2;
  loadComments(false);
});
el.btnCmtReload.addEventListener('click', () => loadComments(false));

el.btnHistCloud.addEventListener('click', async () => {
  if (!state.auth.loggedIn) return;
  state.histMode = 'cloud';
  renderList();
  await loadTab('history', state.cloudHistItems.length === 0);
});
el.btnHistLocal.addEventListener('click', () => {
  state.histMode = 'local';
  renderList();
  setStatus(`local history: ${state.historyItems.length} entries`);
});
el.btnHistReload.addEventListener('click', () => loadTab('history', true));

// Player controls
el.btnPlay.addEventListener('click', () => {
  if (el.video.paused) {
    el.video.play().catch(() => {});
  } else {
    el.video.pause();
  }
});

el.btnAutonext.addEventListener('click', () =>
  persistSettings({ autoNext: !state.settings.autoNext }),
);
el.btnNext.addEventListener('click', () => playNextInQueue());
el.btnMute.addEventListener('click', () => persistSettings({ muted: !state.settings.muted }));
el.volSlider.addEventListener('input', () => setVolume(Number(el.volSlider.value), true));
el.btnAiSum.addEventListener('click', sendAiSummary);

el.btnLike.addEventListener('click', async () => {
  if (!state.current) return;
  try {
    const nextLike = !state.currentLiked;
    const res = await callServer<{ liked: boolean }>('app_like_video', {
      aid: state.current.info.aid,
      like: nextLike,
    });
    state.currentLiked = Boolean(res.liked);
    updateTitleActions();
    setStatus(state.currentLiked ? 'liked video' : 'unliked video');
  } catch (err: any) {
    setStatus(err?.message || 'like failed', true);
  }
});

el.btnToview.addEventListener('click', async () => {
  if (!state.current) return;
  try {
    await callServer('app_add_toview', { bvid: state.current.info.bvid });
    el.btnToview.textContent = '+q ✓';
    setStatus('added to watch later');
    window.setTimeout(() => {
      el.btnToview.textContent = '+q';
    }, 2000);
  } catch (err: any) {
    setStatus(err?.message || 'add queue failed', true);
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
  updateSubtitleProgress(cur);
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
  if (state.settings.autoNext && !state.bossMode) {
    playNextInQueue();
  }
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
  updateSubtitleProgress(el.video.currentTime);
});

el.videoStage.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.05 : -0.05;
    setVolume((state.settings.volume ?? 0.35) + delta, true);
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

el.nowTitle.addEventListener('click', (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLElement>('.owner-link');
  if (!btn) return;
  const mid = Number(btn.dataset.mid || 0);
  if (mid > 0) loadChannel(mid, { page: 1, append: false, switchTab: true });
});

el.btnClosePlayer.addEventListener('click', async () => {
  await saveProgress(true);
  stopMediaPlayback(true);
  state.current = null;
  state.currentLiked = false;
  state.subCues = [];
  state.subTracks = [];
  state.subActiveIdx = -1;
  state.cmtAid = 0;
  state.cmtItems = [];
  el.playerSection.classList.add('hidden');
  updateTitleActions();
  renderActiveSubtitle();
  renderList();
  try {
    await callServer('app_clear_playback');
  } catch {
    // non-fatal
  }
  setStatus('player closed');
});

el.favSelect.addEventListener('change', async () => {
  state.selectedFavId = Number(el.favSelect.value);
  state.favItems = [];
  await loadTab('fav', true);
});
el.btnFavReload.addEventListener('click', () => loadTab('fav', true));

el.chanOrder.addEventListener('change', () => {
  state.chanOrder = el.chanOrder.value as ChannelOrder;
  if (state.chanMid) loadChannel(state.chanMid, { page: 1, append: false, switchTab: true });
});

el.chanFilter.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    state.chanKeyword = el.chanFilter.value.trim();
    if (state.chanMid) loadChannel(state.chanMid, { page: 1, append: false, switchTab: true });
  }
});

el.btnChanPlayAll.addEventListener('click', async () => {
  if (state.chanItems.length === 0) return;
  await persistSettings({ autoNext: true });
  const first = state.chanItems[0];
  await playVideo(first.bvid, first.cid, 'channel');
});

el.subTrackSelect.addEventListener('change', () => {
  const lan = el.subTrackSelect.value;
  if (lan) fetchSubtitlesForCurrent(lan);
});

el.btnSubFollow.addEventListener('click', () => {
  state.subFollow = !state.subFollow;
  el.btnSubFollow.classList.toggle('active', state.subFollow);
});

el.logList.addEventListener('click', async (e) => {
  const target = e.target as HTMLElement;

  if (target.id === 'btn-load-more') {
    if (state.tab === 'rcmd') {
      await loadRecommended(true);
    } else if (state.tab === 'search') {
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
    } else if (state.tab === 'channel' && state.chanMid) {
      await loadChannel(state.chanMid, { page: state.chanPage + 1, append: true, switchTab: true });
    } else if (state.tab === 'history' && state.histMode === 'cloud' && state.auth.loggedIn) {
      await loadCloudHistory(true);
    } else if (state.tab === 'comments') {
      await loadComments(true);
    }
    return;
  }

  const cueRow = target.closest<HTMLElement>('.cue-row');
  if (cueRow) {
    const from = Number(cueRow.dataset.from || 0);
    if (state.current && !state.useIframe) {
      el.video.currentTime = from;
      syncDashAudio(true);
      updateSubtitleProgress(from);
      if (el.video.paused) el.video.play().catch(() => {});
    }
    return;
  }

  const ownerSpan = target.closest<HTMLElement>('.log-owner.clickable, .cmt-author.clickable');
  if (ownerSpan) {
    const mid = Number(ownerSpan.dataset.mid || 0);
    if (mid > 0) {
      e.stopPropagation();
      await loadChannel(mid, { page: 1, append: false, switchTab: true });
      return;
    }
  }

  const row = target.closest<HTMLElement>('.log-row');
  if (!row) return;
  const bvid = row.dataset.bvid;
  const cid = Number(row.dataset.cid || 0) || undefined;
  const prog = Number(row.dataset.prog || 0);
  if (bvid) {
    await saveProgress(true);
    const startTime = state.tab === 'history' && prog > 5 ? prog : undefined;
    await playVideo(bvid, cid, state.tab, startTime);
  }
});

// Auto-dim on mouse leave & flush progress on conversation switch
document.addEventListener('mouseleave', () => {
  if (state.settings.autoHideOnLeave) {
    el.videoStage.classList.add('auto-dim');
  }
});
document.addEventListener('mouseenter', () => {
  el.videoStage.classList.remove('auto-dim');
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) saveProgress(true);
});
window.addEventListener('pagehide', () => {
  saveProgress(true);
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

  if (state.bossMode) {
    if (e.key === '1' || e.key === '2' || e.key === '3') {
      const map: Record<string, BossTheme> = { '1': 'build', '2': 'k8s', '3': 'git' };
      const skin = map[e.key];
      persistSettings({ bossTheme: skin });
      initBossSkin(skin);
    }
    return;
  }

  if (e.code === 'Space') {
    e.preventDefault();
    if (!state.current || state.useIframe) return;
    if (el.video.paused) el.video.play().catch(() => {});
    else el.video.pause();
  } else if (e.code === 'KeyA') {
    e.preventDefault();
    persistSettings({ audioOnly: !state.settings.audioOnly });
    renderAudioTicker();
  } else if (e.code === 'KeyC') {
    e.preventDefault();
    cycleSubtitleMode();
  } else if (e.code === 'KeyM') {
    e.preventDefault();
    persistSettings({ muted: !state.settings.muted });
  } else if (e.key === 'ArrowLeft' && state.current && !state.useIframe) {
    e.preventDefault();
    el.video.currentTime = Math.max(0, el.video.currentTime - 5);
    syncDashAudio(true);
    updateSubtitleProgress(el.video.currentTime);
  } else if (e.key === 'ArrowRight' && state.current && !state.useIframe) {
    e.preventDefault();
    el.video.currentTime = Math.min(el.video.duration || Infinity, el.video.currentTime + 5);
    syncDashAudio(true);
    updateSubtitleProgress(el.video.currentTime);
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    setVolume((state.settings.volume ?? 0.35) + 0.05, true);
  } else if (e.key === 'ArrowDown') {
    e.preventDefault();
    setVolume((state.settings.volume ?? 0.35) - 0.05, true);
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

  const caps = app.getHostCapabilities();
  state.canSendMessage = Boolean((caps as any)?.message);
  el.btnAiSum.classList.toggle('hidden', !state.canSendMessage);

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
