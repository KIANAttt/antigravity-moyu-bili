import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListResourcesRequestSchema,
  ListToolsRequestSchema,
  ReadResourceRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { Storage } from './storage.mjs';
import { BiliClient } from './bili.mjs';
import { MediaProxy } from './proxy.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_URI = 'ui://build-logs/app.html';
const APP_MIME = 'text/html;profile=mcp-app';

function resolveAppHtmlPath() {
  const fromEnv = process.env.BUILD_LOGS_APP_HTML;
  if (fromEnv && fs.existsSync(fromEnv)) return fromEnv;
  const adjacent = path.resolve(__dirname, 'app.html');
  if (fs.existsSync(adjacent)) return adjacent;
  return path.resolve(__dirname, '..', 'dist', 'app.html');
}

const storage = new Storage(process.argv.slice(2));
const bili = new BiliClient(storage);
const proxy = new MediaProxy();

function getUiMeta() {
  return {
    ui: {
      prefersBorder: false,
      csp: {
        resourceDomains: [proxy.origin],
        connectDomains: [proxy.origin],
        frameDomains: ['https://player.bilibili.com'],
      },
    },
  };
}

const TOOLS = [
  {
    name: 'open_build_logs',
    title: 'Build Logs',
    description:
      'Open the Build Logs side-pane stealth Bilibili viewer, optionally searching a query, playing a BV/av/URL video, or opening a tab.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Optional search keyword or URL/BV id' },
        bvid: { type: 'string', description: 'Optional BV id, av id, or bilibili URL to play' },
        mid: { type: 'number', description: 'Optional uploader UID to open in channel view' },
        tab: {
          type: 'string',
          enum: ['rcmd', 'search', 'feed', 'toview', 'fav', 'channel', 'subs', 'comments', 'history'],
          description: 'Optional initial tab to open',
        },
      },
      additionalProperties: false,
    },
    _meta: {
      ui: { resourceUri: APP_URI },
      'com.google.antigravity/ui': {
        entrypoints: [{ type: 'aux_pane', title: 'Build Logs' }],
      },
    },
  },
  {
    name: 'app_get_state',
    title: 'Get Build Logs State',
    description: 'Return current auth status, stealth settings, and playback history.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    _meta: { ui: { visibility: ['app'] } },
  },
  {
    name: 'app_save_settings',
    title: 'Save Stealth Settings',
    description: 'Persist stealth display and playback settings.',
    inputSchema: {
      type: 'object',
      properties: {
        opacity: { type: 'number' },
        brightness: { type: 'number' },
        saturation: { type: 'number' },
        playerHeight: { type: 'number' },
        audioOnly: { type: 'boolean' },
        autoHideOnLeave: { type: 'boolean' },
        preferQuality: { type: 'number' },
        subtitleMode: { type: 'string', enum: ['bar', 'overlay', 'off'] },
        subtitleFontSize: { type: 'number' },
        autoNext: { type: 'boolean' },
        volume: { type: 'number' },
        muted: { type: 'boolean' },
        syncCloudHistory: { type: 'boolean' },
        bossTheme: { type: 'string', enum: ['build', 'k8s', 'git'] },
      },
      additionalProperties: false,
    },
    _meta: { ui: { visibility: ['app'] } },
  },
  {
    name: 'app_search',
    title: 'Search Videos or Resolve ID',
    description: 'Search Bilibili videos by keyword or parse a BV/av/URL directly.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string' },
        page: { type: 'number' },
      },
      required: ['query'],
      additionalProperties: false,
    },
    _meta: { ui: { visibility: ['app'] } },
  },
  {
    name: 'app_resolve_video',
    title: 'Resolve Video Streams',
    description: 'Resolve video info and local proxy stream URLs for a Bilibili video.',
    inputSchema: {
      type: 'object',
      properties: {
        bvid: { type: 'string' },
        cid: { type: 'number' },
        qn: { type: 'number' },
        preferDash: { type: 'boolean' },
        startTime: { type: 'number' },
      },
      required: ['bvid'],
      additionalProperties: false,
    },
    _meta: { ui: { visibility: ['app'] } },
  },
  {
    name: 'app_save_progress',
    title: 'Save Playback Progress',
    description: 'Save resume timestamp for a video.',
    inputSchema: {
      type: 'object',
      properties: {
        bvid: { type: 'string' },
        aid: { type: 'number' },
        cid: { type: 'number' },
        time: { type: 'number' },
        duration: { type: 'number' },
        syncCloud: { type: 'boolean' },
      },
      required: ['bvid', 'time'],
      additionalProperties: false,
    },
    _meta: { ui: { visibility: ['app'] } },
  },
  {
    name: 'app_qr_generate',
    title: 'Generate Login QR Code',
    description: 'Generate a Bilibili QR login code.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    _meta: { ui: { visibility: ['app'] } },
  },
  {
    name: 'app_qr_poll',
    title: 'Poll Login QR Code',
    description: 'Poll Bilibili QR login status and persist cookies on success.',
    inputSchema: {
      type: 'object',
      properties: {
        qrcodeKey: { type: 'string' },
      },
      required: ['qrcodeKey'],
      additionalProperties: false,
    },
    _meta: { ui: { visibility: ['app'] } },
  },
  {
    name: 'app_logout',
    title: 'Logout Bilibili Account',
    description: 'Clear saved Bilibili authentication cookies.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    _meta: { ui: { visibility: ['app'] } },
  },
  {
    name: 'app_get_dynamic',
    title: 'Get Dynamic Video Feed',
    description: 'Fetch followed uploaders recent video feed.',
    inputSchema: {
      type: 'object',
      properties: {
        offset: { type: 'string' },
      },
      additionalProperties: false,
    },
    _meta: { ui: { visibility: ['app'] } },
  },
  {
    name: 'app_get_toview',
    title: 'Get Watch Later Queue',
    description: 'Fetch Bilibili watch later list.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    _meta: { ui: { visibility: ['app'] } },
  },
  {
    name: 'app_get_fav_folders',
    title: 'Get Favorite Folders',
    description: 'Fetch created Bilibili favorite folders.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    _meta: { ui: { visibility: ['app'] } },
  },
  {
    name: 'app_get_fav_items',
    title: 'Get Favorite Folder Items',
    description: 'Fetch videos in a Bilibili favorite folder.',
    inputSchema: {
      type: 'object',
      properties: {
        mediaId: { type: 'number' },
        page: { type: 'number' },
      },
      required: ['mediaId'],
      additionalProperties: false,
    },
    _meta: { ui: { visibility: ['app'] } },
  },
  {
    name: 'app_get_space_videos',
    title: 'Get Uploader Channel Videos',
    description: 'Fetch uploader profile info and submitted videos.',
    inputSchema: {
      type: 'object',
      properties: {
        mid: { type: 'number' },
        page: { type: 'number' },
        order: { type: 'string', enum: ['pubdate', 'click', 'stow'] },
        keyword: { type: 'string' },
      },
      required: ['mid'],
      additionalProperties: false,
    },
    _meta: { ui: { visibility: ['app'] } },
  },
  {
    name: 'app_get_subtitles',
    title: 'Get Video Subtitles',
    description: 'Fetch official Bilibili CC or AI subtitle tracks and cues.',
    inputSchema: {
      type: 'object',
      properties: {
        bvid: { type: 'string' },
        cid: { type: 'number' },
        lan: { type: 'string' },
      },
      required: ['bvid', 'cid'],
      additionalProperties: false,
    },
    _meta: { ui: { visibility: ['app'] } },
  },
  {
    name: 'app_get_cloud_history',
    title: 'Get Cloud Watch History',
    description: 'Fetch synced Bilibili cross-device watch history.',
    inputSchema: {
      type: 'object',
      properties: {
        max: { type: 'number' },
        viewAt: { type: 'number' },
      },
      additionalProperties: false,
    },
    _meta: { ui: { visibility: ['app'] } },
  },
  {
    name: 'app_clear_playback',
    title: 'Clear Last Playback State',
    description: 'Clear saved cross-conversation resume state.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    _meta: { ui: { visibility: ['app'] } },
  },
  {
    name: 'app_get_rcmd',
    title: 'Get Recommended Videos',
    description: 'Fetch Bilibili homepage recommended video feed.',
    inputSchema: {
      type: 'object',
      properties: {
        freshIdx: { type: 'number' },
      },
      additionalProperties: false,
    },
    _meta: { ui: { visibility: ['app'] } },
  },
  {
    name: 'app_get_comments',
    title: 'Get Video Comments',
    description: 'Fetch hot or latest monochrome comments for a video.',
    inputSchema: {
      type: 'object',
      properties: {
        aid: { type: 'number' },
        mode: { type: 'number' },
        next: { type: 'number' },
      },
      required: ['aid'],
      additionalProperties: false,
    },
    _meta: { ui: { visibility: ['app'] } },
  },
  {
    name: 'app_like_video',
    title: 'Like or Unlike Video',
    description: 'Toggle like status on a Bilibili video.',
    inputSchema: {
      type: 'object',
      properties: {
        aid: { type: 'number' },
        like: { type: 'boolean' },
      },
      required: ['aid', 'like'],
      additionalProperties: false,
    },
    _meta: { ui: { visibility: ['app'] } },
  },
  {
    name: 'app_add_toview',
    title: 'Add Video to Watch Later',
    description: 'Add a Bilibili video to the watch later queue.',
    inputSchema: {
      type: 'object',
      properties: {
        bvid: { type: 'string' },
      },
      required: ['bvid'],
      additionalProperties: false,
    },
    _meta: { ui: { visibility: ['app'] } },
  },
];

async function resolveVideoPayload({ bvid, cid, qn, preferDash, startTime }) {
  const target = (await bili.parseVideoInput(bvid)) || { bvid };
  const info = await bili.getVideoInfo(target);
  const chosenCid = Number(cid || info.cid || info.pages[0]?.cid);
  const chosenQn = Number(qn || storage.getSettings().preferQuality || 64);
  const useDash = Boolean(preferDash) || chosenQn >= 80;
  const rawPlay = await bili.getPlayUrl(info.bvid, chosenCid, chosenQn, useDash);

  const videoUrl = proxy.registerStream(rawPlay.videoUrls);
  const audioUrl =
    rawPlay.mode === 'dash' && rawPlay.audioUrls.length > 0
      ? proxy.registerStream(rawPlay.audioUrls)
      : '';

  const prev = storage.getHistory().find((h) => h.bvid === info.bvid);
  const explicitStart = Number(startTime || 0);
  const resumeTime =
    explicitStart > 5 && explicitStart < info.duration - 5
      ? explicitStart
      : prev && prev.cid === chosenCid && prev.progress > 5 && prev.progress < info.duration - 5
        ? prev.progress
        : 0;

  const activePage = info.pages.find((p) => p.cid === chosenCid);
  const history = storage.recordHistory({
    bvid: info.bvid,
    aid: info.aid,
    cid: chosenCid,
    mid: info.mid,
    title: info.title,
    owner: info.owner,
    duration: activePage?.duration || info.duration,
    durationText: activePage?.durationText || info.durationText,
    progress: resumeTime,
  });

  storage.saveLastPlayback({
    bvid: info.bvid,
    aid: info.aid,
    cid: chosenCid,
    mid: info.mid,
    title: info.title,
    owner: info.owner,
    duration: activePage?.duration || info.duration,
    progress: resumeTime,
  });

  const liked = await bili.checkLiked(info.aid).catch(() => false);

  return {
    info,
    cid: chosenCid,
    resumeTime,
    liked,
    history,
    play: {
      mode: rawPlay.mode,
      videoUrl,
      audioUrl,
      quality: rawPlay.quality,
      acceptQuality: rawPlay.acceptQuality,
      acceptDescription: rawPlay.acceptDescription,
      iframeUrl: rawPlay.iframeUrl,
    },
  };
}

async function handleSearch(query, page = 1) {
  const q = String(query || '').trim();
  if (!q) return { items: [], page: 1, hasMore: false, directVideo: null, spaceMid: 0 };
  const spaceTarget = bili.parseSpaceInput(q);
  if (spaceTarget) {
    return { items: [], page: 1, hasMore: false, directVideo: null, spaceMid: spaceTarget.mid };
  }
  const parsed = await bili.parseVideoInput(q);
  if (parsed) {
    const info = await bili.getVideoInfo(parsed);
    const item = {
      bvid: info.bvid,
      aid: info.aid,
      mid: info.mid,
      title: info.title,
      owner: info.owner,
      durationText: info.durationText,
      duration: info.duration,
    };
    return { items: [item], page: 1, hasMore: false, directVideo: info, spaceMid: 0 };
  }
  const res = await bili.searchVideos(q, page);
  return { ...res, directVideo: null, spaceMid: 0 };
}

function okResult(text, structuredContent) {
  return {
    content: [{ type: 'text', text }],
    structuredContent,
  };
}

function errResult(message) {
  return {
    isError: true,
    content: [{ type: 'text', text: message }],
    structuredContent: { error: message },
  };
}

const server = new Server(
  { name: 'build-logs-mcp', version: '0.2.0' },
  { capabilities: { tools: {}, resources: {} } },
);

server.setRequestHandler(ListResourcesRequestSchema, async () => ({
  resources: [
    {
      uri: APP_URI,
      name: 'Build Logs App',
      description: 'Stealth Build Logs side-pane UI',
      mimeType: APP_MIME,
      _meta: getUiMeta(),
    },
  ],
}));

server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
  if (request.params.uri !== APP_URI) {
    throw new Error(`Unknown resource: ${request.params.uri}`);
  }
  const htmlPath = resolveAppHtmlPath();
  if (!fs.existsSync(htmlPath)) {
    throw new Error(`UI bundle missing at ${htmlPath}`);
  }
  const html = fs.readFileSync(htmlPath, 'utf8');
  return {
    contents: [
      {
        uri: APP_URI,
        mimeType: APP_MIME,
        text: html,
        _meta: getUiMeta(),
      },
    ],
  };
});

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: TOOLS,
}));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args = {} } = request.params;
  try {
    switch (name) {
      case 'open_build_logs': {
        const auth = bili.getAuthStatus();
        const settings = storage.getSettings();
        const history = storage.getHistory();
        const payload = {
          auth,
          settings,
          history,
          lastPlayback: storage.getLastPlayback(),
          tab:
            args.tab ||
            (args.mid ? 'channel' : args.query || args.bvid ? 'search' : 'history'),
          query: args.query || '',
          channelMid: Number(args.mid || 0),
          initialSearch: null,
          initialVideo: null,
          initError: '',
        };
        if (args.bvid) {
          try {
            payload.initialVideo = await resolveVideoPayload({ bvid: args.bvid });
            payload.history = payload.initialVideo.history;
          } catch (err) {
            payload.initError = err?.message || 'Failed to load video';
          }
        } else if (args.query) {
          try {
            payload.initialSearch = await handleSearch(args.query, 1);
            if (payload.initialSearch.spaceMid) {
              payload.channelMid = payload.initialSearch.spaceMid;
              payload.tab = 'channel';
            } else if (payload.initialSearch.directVideo) {
              payload.initialVideo = await resolveVideoPayload({
                bvid: payload.initialSearch.directVideo.bvid,
              });
              payload.history = payload.initialVideo.history;
            }
          } catch (err) {
            payload.initError = err?.message || 'Search failed';
          }
        }
        return okResult(
          payload.initialVideo
            ? `Build Logs ready: ${payload.initialVideo.info.title} (${payload.initialVideo.info.bvid})`
            : 'Build Logs ready.',
          payload,
        );
      }

      case 'app_get_state': {
        return okResult('state', {
          auth: bili.getAuthStatus(),
          settings: storage.getSettings(),
          history: storage.getHistory(),
          lastPlayback: storage.getLastPlayback(),
        });
      }

      case 'app_save_settings': {
        const settings = storage.saveSettings(args || {});
        return okResult('settings saved', { settings });
      }

      case 'app_search': {
        const res = await handleSearch(args.query, args.page || 1);
        return okResult(`found ${res.items.length} items`, res);
      }

      case 'app_resolve_video': {
        const resolved = await resolveVideoPayload(args);
        return okResult(`resolved ${resolved.info.bvid}`, resolved);
      }

      case 'app_save_progress': {
        const updated = storage.updateProgress(args.bvid, args.cid, args.time, args.duration);
        let cloudSynced = false;
        const shouldSync =
          storage.getSettings().syncCloudHistory &&
          bili.getAuthStatus().loggedIn &&
          args.syncCloud !== false;
        if (shouldSync) {
          const aid = Number(args.aid || updated?.aid || 0);
          const cid = Number(args.cid || updated?.cid || 0);
          if (aid > 0 && cid > 0) {
            try {
              const r = await bili.reportHistoryProgress({ aid, cid, progress: args.time });
              cloudSynced = r.synced;
            } catch {
              // cloud sync failure is non-fatal
            }
          }
        }
        return okResult('progress saved', { updated, history: storage.getHistory(), cloudSynced });
      }

      case 'app_qr_generate': {
        const qr = await bili.generateQrCode();
        return okResult('qr generated', qr);
      }

      case 'app_qr_poll': {
        const status = await bili.pollQrCode(args.qrcodeKey);
        return okResult(status.status, {
          ...status,
          auth: bili.getAuthStatus(),
        });
      }

      case 'app_logout': {
        storage.clearAuth();
        return okResult('logged out', { auth: bili.getAuthStatus() });
      }

      case 'app_get_dynamic': {
        const feed = await bili.getDynamicFeed(args.offset || '');
        return okResult(`feed ${feed.items.length}`, feed);
      }

      case 'app_get_toview': {
        const queue = await bili.getWatchLater();
        return okResult(`queue ${queue.items.length}`, queue);
      }

      case 'app_get_fav_folders': {
        const folders = await bili.getFavFolders();
        return okResult(`folders ${folders.folders.length}`, folders);
      }

      case 'app_get_fav_items': {
        const items = await bili.getFavItems(args.mediaId, args.page || 1);
        return okResult(`fav items ${items.items.length}`, items);
      }

      case 'app_get_space_videos': {
        const page = Math.max(1, Number(args.page) || 1);
        const spaceVideos = await bili.getSpaceVideos(args.mid, {
          page,
          order: args.order || 'pubdate',
          keyword: args.keyword || '',
        });
        let channelInfo = { mid: Number(args.mid), name: '', fans: 0, archiveCount: 0 };
        if (page === 1 && !spaceVideos.items[0]?.owner) {
          try {
            channelInfo = await bili.getSpaceInfo(args.mid);
          } catch {
            // profile lookup is non-fatal
          }
        }
        const name = channelInfo.name || spaceVideos.items[0]?.owner || `uid:${args.mid}`;
        const items = spaceVideos.items.map((it) => (it.owner ? it : { ...it, owner: name }));
        return okResult(`channel ${items.length}`, {
          channel: {
            mid: Number(args.mid),
            name,
            fans: channelInfo.fans,
            total: spaceVideos.total,
          },
          items,
          page: spaceVideos.page,
          hasMore: spaceVideos.hasMore,
        });
      }

      case 'app_get_subtitles': {
        const subs = await bili.getSubtitles(args.bvid, args.cid, args.lan || '');
        return okResult(`subtitles ${subs.cues.length}`, subs);
      }

      case 'app_get_cloud_history': {
        const res = await bili.getCloudHistory({
          max: args.max || 0,
          viewAt: args.viewAt || 0,
        });
        return okResult(`cloud history ${res.items.length}`, res);
      }

      case 'app_clear_playback': {
        storage.clearLastPlayback();
        return okResult('playback cleared', { lastPlayback: null });
      }

      case 'app_get_rcmd': {
        const rcmd = await bili.getRecommendedFeed(args.freshIdx || 1);
        return okResult(`rcmd ${rcmd.items.length}`, rcmd);
      }

      case 'app_get_comments': {
        const cmts = await bili.getComments(args.aid, {
          mode: args.mode || 3,
          next: args.next || 0,
        });
        return okResult(`comments ${cmts.items.length}`, cmts);
      }

      case 'app_like_video': {
        const res = await bili.likeVideo(args.aid, args.like !== false);
        return okResult(res.liked ? 'liked' : 'unliked', res);
      }

      case 'app_add_toview': {
        const res = await bili.addToWatchLater(args.bvid);
        return okResult('added to watch later', res);
      }

      default:
        return errResult(`Unknown tool: ${name}`);
    }
  } catch (err) {
    return errResult(err?.message || String(err));
  }
});

async function main() {
  await proxy.start();
  console.error(`[build-logs] media proxy listening on ${proxy.origin}`);
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('[build-logs] MCP stdio server connected');
}

process.on('SIGINT', async () => {
  await proxy.stop();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  await proxy.stop();
  process.exit(0);
});

main().catch((err) => {
  console.error('[build-logs] fatal startup error:', err);
  process.exit(1);
});
