import crypto from 'node:crypto';
import QRCode from 'qrcode';

export const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const MIXIN_KEY_ENC_TAB = [
  46, 47, 18, 2, 53, 8, 23, 32, 15, 50, 10, 31, 58, 3, 45, 35,
  27, 43, 5, 49, 33, 9, 42, 19, 29, 28, 14, 39, 12, 38, 41, 13,
  37, 48, 7, 16, 24, 55, 40, 61, 26, 17, 0, 1, 60, 51, 30, 4,
  22, 25, 54, 21, 56, 59, 6, 63, 57, 62, 11, 36, 20, 34, 44, 52,
];

export function stripHtmlAndDecode(text) {
  if (!text) return '';
  return String(text)
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function formatDuration(secondsOrText) {
  if (typeof secondsOrText === 'string' && secondsOrText.includes(':')) {
    return secondsOrText;
  }
  const sec = Math.max(0, Math.floor(Number(secondsOrText) || 0));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  const pad = (n) => String(n).padStart(2, '0');
  if (h > 0) return `${h}:${pad(m)}:${pad(s)}`;
  return `${pad(m)}:${pad(s)}`;
}

export class BiliClient {
  constructor(storage) {
    this.storage = storage;
    this.wbiCache = null;
  }

  getAuthStatus() {
    const s = this.storage.getSession();
    return {
      loggedIn: Boolean(s.cookies?.SESSDATA),
      uname: s.uname || '',
      mid: Number(s.mid || 0),
    };
  }

  buildCookieHeader() {
    const s = this.storage.getSession();
    const map = { ...(s.cookies || {}) };
    if (s.buvid3 && !map.buvid3) map.buvid3 = s.buvid3;
    if (s.buvid4 && !map.buvid4) map.buvid4 = s.buvid4;
    return Object.entries(map)
      .filter(([, v]) => Boolean(v))
      .map(([k, v]) => `${k}=${v}`)
      .join('; ');
  }

  buildHeaders(extra = {}) {
    const cookie = this.buildCookieHeader();
    const headers = {
      'User-Agent': USER_AGENT,
      Referer: 'https://www.bilibili.com/',
      Origin: 'https://www.bilibili.com',
      Accept: 'application/json, text/plain, */*',
      ...extra,
    };
    if (cookie) headers.Cookie = cookie;
    return headers;
  }

  async fetchJson(url, options = {}) {
    const res = await fetch(url, {
      ...options,
      headers: this.buildHeaders(options.headers || {}),
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} for ${url}`);
    }
    const json = await res.json();
    return { json, res };
  }

  async ensureBuvid(forceRefresh = false) {
    const s = this.storage.getSession();
    if (!forceRefresh && s.buvid3) return s;
    try {
      const res = await fetch('https://api.bilibili.com/x/frontend/finger/spi', {
        headers: { 'User-Agent': USER_AGENT },
      });
      if (res.ok) {
        const json = await res.json();
        if (json.code === 0 && json.data) {
          return this.storage.saveSession({
            buvid3: json.data.b_3 || '',
            buvid4: json.data.b_4 || '',
          });
        }
      }
    } catch (err) {
      console.error('[bili] ensureBuvid failed:', err?.message || err);
    }
    return s;
  }

  async getWbiKeys(forceRefresh = false) {
    const now = Date.now();
    if (!forceRefresh && this.wbiCache && now - this.wbiCache.fetchedAt < 30 * 60 * 1000) {
      return this.wbiCache;
    }
    await this.ensureBuvid();
    const { json } = await this.fetchJson('https://api.bilibili.com/x/web-interface/nav');
    const data = json?.data || {};
    const imgUrl = data?.wbi_img?.img_url || '';
    const subUrl = data?.wbi_img?.sub_url || '';
    if (!imgUrl || !subUrl) {
      throw new Error(`Failed to fetch WBI keys (code=${json?.code})`);
    }
    const extractKey = (u) => u.slice(u.lastIndexOf('/') + 1, u.lastIndexOf('.'));
    const imgKey = extractKey(imgUrl);
    const subKey = extractKey(subUrl);
    const rawKey = imgKey + subKey;
    const mixinKey = MIXIN_KEY_ENC_TAB.map((i) => rawKey[i] || '')
      .join('')
      .slice(0, 32);

    if (data.isLogin && data.mid) {
      const s = this.storage.getSession();
      if (s.uname !== data.uname || Number(s.mid) !== Number(data.mid)) {
        this.storage.saveSession({ uname: data.uname || '', mid: Number(data.mid) });
      }
    }

    this.wbiCache = { imgKey, subKey, mixinKey, fetchedAt: now };
    return this.wbiCache;
  }

  async signWbi(params, forceRefresh = false) {
    const { mixinKey } = await this.getWbiKeys(forceRefresh);
    const wts = Math.floor(Date.now() / 1000);
    const allParams = { ...params, wts };
    const chrFilter = /[!'()*]/g;
    const query = Object.keys(allParams)
      .sort()
      .map((key) => {
        const val = String(allParams[key] ?? '').replace(chrFilter, '');
        return `${encodeURIComponent(key)}=${encodeURIComponent(val)}`;
      })
      .join('&');
    const wRid = crypto.createHash('md5').update(query + mixinKey).digest('hex');
    return `${query}&w_rid=${wRid}`;
  }

  async parseVideoInput(raw) {
    const text = String(raw || '').trim();
    if (!text) return null;

    const bvDirect = text.match(/\b(BV[0-9A-Za-z]{10})\b/);
    if (bvDirect) return { bvid: bvDirect[1] };

    const avDirect = text.match(/(?:^|\/|\b)av(\d+)\b/i);
    if (avDirect) return { aid: Number(avDirect[1]) };

    const shortMatch = text.match(/https?:\/\/b23\.tv\/[0-9A-Za-z]+/);
    if (shortMatch) {
      try {
        const res = await fetch(shortMatch[0], {
          method: 'GET',
          redirect: 'follow',
          headers: { 'User-Agent': USER_AGENT },
        });
        const finalUrl = res.url || '';
        const bvResolved = finalUrl.match(/\b(BV[0-9A-Za-z]{10})\b/);
        if (bvResolved) return { bvid: bvResolved[1] };
        const avResolved = finalUrl.match(/\/av(\d+)\b/i);
        if (avResolved) return { aid: Number(avResolved[1]) };
      } catch (err) {
        console.error('[bili] b23.tv resolve error:', err?.message || err);
      }
    }
    return null;
  }

  parseSpaceInput(raw) {
    const text = String(raw || '').trim();
    if (!text) return null;
    const spaceUrl = text.match(/space\.bilibili\.com\/(\d+)/i);
    if (spaceUrl) return { mid: Number(spaceUrl[1]) };
    const uidPrefix = text.match(/^(?:uid|mid)\s*[:：]\s*(\d+)$/i);
    if (uidPrefix) return { mid: Number(uidPrefix[1]) };
    return null;
  }

  async searchVideos(keyword, page = 1) {
    await this.ensureBuvid();
    const runSearch = async (forceRefresh) => {
      const qs = await this.signWbi(
        {
          search_type: 'video',
          keyword: String(keyword || '').trim(),
          page: Math.max(1, Number(page) || 1),
          page_size: 20,
        },
        forceRefresh,
      );
      const { json } = await this.fetchJson(
        `https://api.bilibili.com/x/web-interface/wbi/search/type?${qs}`,
      );
      return json;
    };

    let json = await runSearch(false);
    if (json.code === -412 || json.code === -352 || json.code === -403) {
      json = await runSearch(true);
    }
    if (json.code !== 0) {
      throw new Error(`Search failed (${json.code}): ${json.message || 'unknown error'}`);
    }

    const result = Array.isArray(json.data?.result) ? json.data.result : [];
    const items = result
      .filter((r) => r.bvid)
      .map((r) => ({
        bvid: r.bvid,
        aid: Number(r.aid || 0),
        mid: Number(r.mid || 0),
        title: stripHtmlAndDecode(r.title),
        owner: stripHtmlAndDecode(r.author),
        durationText: formatDuration(r.duration || '00:00'),
        playCount: Number(r.play || 0),
        pubdate: Number(r.pubdate || 0),
      }));

    return {
      items,
      page: Number(json.data?.page || page),
      numResults: Number(json.data?.numResults || items.length),
      hasMore: items.length >= 20,
    };
  }

  async getVideoInfo(target) {
    const query = target?.bvid
      ? `bvid=${encodeURIComponent(target.bvid)}`
      : `aid=${encodeURIComponent(target.aid)}`;
    const { json } = await this.fetchJson(`https://api.bilibili.com/x/web-interface/view?${query}`);
    if (json.code !== 0 || !json.data) {
      throw new Error(`Video info failed (${json.code}): ${json.message || 'not found'}`);
    }
    const d = json.data;
    const pages = Array.isArray(d.pages)
      ? d.pages.map((p) => ({
          cid: Number(p.cid),
          page: Number(p.page),
          part: stripHtmlAndDecode(p.part) || `P${p.page}`,
          duration: Number(p.duration || 0),
          durationText: formatDuration(p.duration || 0),
        }))
      : [];

    return {
      bvid: d.bvid,
      aid: Number(d.aid),
      cid: Number(d.cid || pages[0]?.cid || 0),
      title: stripHtmlAndDecode(d.title),
      owner: stripHtmlAndDecode(d.owner?.name || ''),
      mid: Number(d.owner?.mid || 0),
      duration: Number(d.duration || 0),
      durationText: formatDuration(d.duration || 0),
      desc: stripHtmlAndDecode(d.desc || '').slice(0, 280),
      pages,
    };
  }

  async getPlayUrl(bvid, cid, qn = 64, preferDash = false) {
    const requestPlay = async (fnval) => {
      const qs = await this.signWbi({
        bvid,
        cid,
        qn,
        fnval,
        fnver: 0,
        fourk: 0,
        otype: 'json',
      });
      const { json } = await this.fetchJson(
        `https://api.bilibili.com/x/player/wbi/playurl?${qs}`,
      );
      return json;
    };

    const iframeUrl = `https://player.bilibili.com/player.html?bvid=${encodeURIComponent(
      bvid,
    )}&cid=${encodeURIComponent(cid)}&high_quality=1&danmaku=0&autoplay=1`;

    if (!preferDash) {
      const mp4Json = await requestPlay(1);
      if (mp4Json.code === 0 && Array.isArray(mp4Json.data?.durl) && mp4Json.data.durl.length > 0) {
        const d0 = mp4Json.data.durl[0];
        const videoUrls = [d0.url, ...(Array.isArray(d0.backup_url) ? d0.backup_url : [])].filter(
          Boolean,
        );
        return {
          mode: 'mp4',
          videoUrls,
          audioUrls: [],
          quality: Number(mp4Json.data.quality || qn),
          acceptQuality: mp4Json.data.accept_quality || [],
          acceptDescription: mp4Json.data.accept_description || [],
          iframeUrl,
        };
      }
    }

    const dashJson = await requestPlay(16);
    if (dashJson.code !== 0 || !dashJson.data?.dash) {
      throw new Error(
        `Playurl failed (${dashJson.code}): ${dashJson.message || 'no stream available'}`,
      );
    }

    const dash = dashJson.data.dash;
    const videos = Array.isArray(dash.video) ? dash.video : [];
    const audios = Array.isArray(dash.audio) ? dash.audio : [];

    // Prefer AVC/H.264 (codecid === 7) for universal Chromium WebView2 playback
    const withinQn = videos.filter((v) => Number(v.id) <= Number(qn));
    const candidates = withinQn.length > 0 ? withinQn : videos;
    const avcCandidates = candidates.filter((v) => Number(v.codecid) === 7);
    const pool = avcCandidates.length > 0 ? avcCandidates : candidates;
    pool.sort((a, b) => Number(b.id) - Number(a.id) || Number(b.bandwidth || 0) - Number(a.bandwidth || 0));
    const chosenVideo = pool[0];

    audios.sort((a, b) => Number(b.bandwidth || 0) - Number(a.bandwidth || 0));
    const chosenAudio = audios[0];

    if (!chosenVideo?.baseUrl && !chosenVideo?.base_url) {
      throw new Error('No playable DASH video stream found');
    }

    const collectUrls = (s) =>
      !s
        ? []
        : [s.baseUrl || s.base_url, ...(Array.isArray(s.backupUrl || s.backup_url) ? s.backupUrl || s.backup_url : [])].filter(
            Boolean,
          );

    return {
      mode: 'dash',
      videoUrls: collectUrls(chosenVideo),
      audioUrls: collectUrls(chosenAudio),
      quality: Number(chosenVideo.id || dashJson.data.quality || qn),
      acceptQuality: dashJson.data.accept_quality || [],
      acceptDescription: dashJson.data.accept_description || [],
      iframeUrl,
    };
  }

  async generateQrCode() {
    const { json } = await this.fetchJson(
      'https://passport.bilibili.com/x/passport-login/web/qrcode/generate',
    );
    if (json.code !== 0 || !json.data?.url || !json.data?.qrcode_key) {
      throw new Error(`QR generate failed (${json.code})`);
    }
    const dataUrl = await QRCode.toDataURL(json.data.url, {
      width: 180,
      margin: 2,
      color: {
        dark: '#181818',
        light: '#c8c8c8',
      },
    });
    return {
      qrcodeKey: json.data.qrcode_key,
      qrDataUrl: dataUrl,
    };
  }

  async pollQrCode(qrcodeKey) {
    const { json, res } = await this.fetchJson(
      `https://passport.bilibili.com/x/passport-login/web/qrcode/poll?qrcode_key=${encodeURIComponent(
        qrcodeKey,
      )}`,
    );
    if (json.code !== 0) {
      throw new Error(`QR poll failed (${json.code})`);
    }
    const statusCode = Number(json.data?.code);
    if (statusCode === 86101) return { status: 'waiting', message: 'awaiting scan' };
    if (statusCode === 86090) return { status: 'scanned', message: 'scanned, confirm on phone' };
    if (statusCode === 86038) return { status: 'expired', message: 'qr expired' };
    if (statusCode !== 0) {
      return { status: 'error', message: json.data?.message || `code ${statusCode}` };
    }

    const cookies = { ...this.storage.getSession().cookies };
    if (typeof res.headers.getSetCookie === 'function') {
      for (const rawCookie of res.headers.getSetCookie()) {
        const part = rawCookie.split(';')[0];
        const eq = part.indexOf('=');
        if (eq > 0) {
          cookies[part.slice(0, eq).trim()] = part.slice(eq + 1).trim();
        }
      }
    }
    if (json.data?.url) {
      try {
        const u = new URL(json.data.url);
        for (const k of ['SESSDATA', 'bili_jct', 'DedeUserID', 'DedeUserID__ckMd5']) {
          const val = u.searchParams.get(k);
          if (val) cookies[k] = val;
        }
      } catch {
        // ignore URL parse error
      }
    }

    this.storage.saveSession({ cookies });
    this.wbiCache = null;

    let uname = '';
    let mid = Number(cookies.DedeUserID || 0);
    try {
      const { json: navJson } = await this.fetchJson('https://api.bilibili.com/x/web-interface/nav');
      if (navJson.code === 0 && navJson.data) {
        uname = navJson.data.uname || '';
        mid = Number(navJson.data.mid || mid);
      }
    } catch {
      // fallback to DedeUserID
    }
    this.storage.saveSession({ cookies, uname, mid });
    return { status: 'authenticated', uname, mid };
  }

  requireAuth() {
    const auth = this.getAuthStatus();
    if (!auth.loggedIn) {
      throw new Error('Authentication required: scan QR in [guest] first');
    }
    return auth;
  }

  async getDynamicFeed(offset = '') {
    this.requireAuth();
    const offsetPart = offset ? `&offset=${encodeURIComponent(offset)}` : '';
    const { json } = await this.fetchJson(
      `https://api.bilibili.com/x/polymer/web-dynamic/v1/feed/all?type=video${offsetPart}`,
    );
    if (json.code !== 0) {
      throw new Error(`Dynamic feed failed (${json.code}): ${json.message || 'error'}`);
    }
    const rawItems = Array.isArray(json.data?.items) ? json.data.items : [];
    const items = [];
    for (const item of rawItems) {
      const archive = item?.modules?.module_dynamic?.major?.archive;
      const author = item?.modules?.module_author;
      if (!archive?.bvid) continue;
      items.push({
        bvid: archive.bvid,
        aid: Number(archive.aid || 0),
        mid: Number(author?.mid || 0),
        title: stripHtmlAndDecode(archive.title),
        owner: stripHtmlAndDecode(author?.name || ''),
        durationText: formatDuration(archive.duration_text || '00:00'),
        pubTime: author?.pub_time || '',
      });
    }
    return {
      items,
      nextOffset: json.data?.offset || '',
      hasMore: Boolean(json.data?.has_more && json.data?.offset),
    };
  }

  async getWatchLater() {
    this.requireAuth();
    const { json } = await this.fetchJson('https://api.bilibili.com/x/v2/history/toview/web');
    if (json.code !== 0) {
      throw new Error(`Watch later failed (${json.code}): ${json.message || 'error'}`);
    }
    const list = Array.isArray(json.data?.list) ? json.data.list : [];
    return {
      items: list
        .filter((v) => v.bvid)
        .map((v) => ({
          bvid: v.bvid,
          aid: Number(v.aid || 0),
          cid: Number(v.cid || 0),
          mid: Number(v.owner?.mid || 0),
          title: stripHtmlAndDecode(v.title),
          owner: stripHtmlAndDecode(v.owner?.name || ''),
          duration: Number(v.duration || 0),
          durationText: formatDuration(v.duration || 0),
          progress: Number(v.progress || 0),
        })),
    };
  }

  async getFavFolders() {
    const auth = this.requireAuth();
    let mid = auth.mid;
    if (!mid) {
      await this.getWbiKeys(true);
      mid = this.getAuthStatus().mid;
    }
    const { json } = await this.fetchJson(
      `https://api.bilibili.com/x/v3/fav/folder/created/list-all?up_mid=${encodeURIComponent(mid)}`,
    );
    if (json.code !== 0) {
      throw new Error(`Fav folders failed (${json.code}): ${json.message || 'error'}`);
    }
    const list = Array.isArray(json.data?.list) ? json.data.list : [];
    return {
      folders: list.map((f) => ({
        id: Number(f.id),
        title: stripHtmlAndDecode(f.title),
        mediaCount: Number(f.media_count || 0),
      })),
    };
  }

  async getFavItems(mediaId, page = 1) {
    this.requireAuth();
    const { json } = await this.fetchJson(
      `https://api.bilibili.com/x/v3/fav/resource/list?media_id=${encodeURIComponent(
        mediaId,
      )}&pn=${Math.max(1, Number(page) || 1)}&ps=20&platform=web`,
    );
    if (json.code !== 0) {
      throw new Error(`Fav items failed (${json.code}): ${json.message || 'error'}`);
    }
    const medias = Array.isArray(json.data?.medias) ? json.data.medias : [];
    return {
      items: medias
        .filter((m) => m.bvid && m.title !== '已失效视频')
        .map((m) => ({
          bvid: m.bvid,
          aid: Number(m.id || 0),
          mid: Number(m.upper?.mid || 0),
          title: stripHtmlAndDecode(m.title),
          owner: stripHtmlAndDecode(m.upper?.name || ''),
          duration: Number(m.duration || 0),
          durationText: formatDuration(m.duration || 0),
        })),
      hasMore: Boolean(json.data?.has_more),
      page: Number(page || 1),
    };
  }

  async getSpaceInfo(mid) {
    const uid = Number(mid);
    if (!uid) throw new Error('Invalid uploader mid');
    const { json } = await this.fetchJson(
      `https://api.bilibili.com/x/web-interface/card?mid=${encodeURIComponent(uid)}`,
    );
    if (json.code !== 0 || !json.data?.card) {
      return { mid: uid, name: `uid:${uid}`, fans: 0, archiveCount: 0 };
    }
    return {
      mid: uid,
      name: stripHtmlAndDecode(json.data.card.name || `uid:${uid}`),
      fans: Number(json.data.follower || 0),
      archiveCount: Number(json.data.archive_count || 0),
    };
  }

  async getSpaceVideos(mid, { page = 1, order = 'pubdate', keyword = '' } = {}) {
    const uid = Number(mid);
    if (!uid) throw new Error('Invalid uploader mid');
    await this.ensureBuvid();
    const safeOrder = ['pubdate', 'click', 'stow'].includes(order) ? order : 'pubdate';
    const safePage = Math.max(1, Number(page) || 1);
    const cleanKeyword = String(keyword || '').trim();

    const spaceHeaders = {
      Referer: `https://space.bilibili.com/${uid}/video`,
      Origin: 'https://space.bilibili.com',
    };

    if (this.getAuthStatus().loggedIn) {
      const runSpace = async (forceRefresh) => {
        const params = { mid: uid, pn: safePage, ps: 30, order: safeOrder };
        if (cleanKeyword) params.keyword = cleanKeyword;
        const qs = await this.signWbi(params, forceRefresh);
        const { json } = await this.fetchJson(
          `https://api.bilibili.com/x/space/wbi/arc/search?${qs}`,
          { headers: spaceHeaders },
        );
        return json;
      };

      try {
        let json = await runSpace(false);
        if (json.code === -412 || json.code === -352 || json.code === -403) {
          json = await runSpace(true);
        }
        if (json.code === 0) {
          const vlist = Array.isArray(json.data?.list?.vlist) ? json.data.list.vlist : [];
          const total = Number(json.data?.page?.count || vlist.length);
          const items = vlist
            .filter((v) => v.bvid)
            .map((v) => ({
              bvid: v.bvid,
              aid: Number(v.aid || 0),
              mid: Number(v.mid || uid),
              title: stripHtmlAndDecode(v.title),
              owner: stripHtmlAndDecode(v.author || ''),
              durationText: formatDuration(v.length || '00:00'),
              playCount: Number(v.play || 0),
              created: Number(v.created || 0),
            }));
          return {
            mid: uid,
            total,
            page: safePage,
            hasMore: safePage * 30 < total && items.length > 0,
            items,
          };
        }
      } catch (err) {
        console.error('[bili] space wbi fallback to recArchives:', err?.message || err);
      }
    }

    const orderby = safeOrder === 'click' ? 'views' : 'pubdate';
    const fallbackUrl =
      `https://api.bilibili.com/x/series/recArchivesByKeywords?mid=${encodeURIComponent(uid)}` +
      `&keywords=${encodeURIComponent(cleanKeyword)}&ps=30&pn=${safePage}&orderby=${orderby}`;
    let json;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        ({ json } = await this.fetchJson(fallbackUrl, { headers: spaceHeaders }));
        break;
      } catch (err) {
        if (attempt < 2 && String(err?.message || '').includes('HTTP 412')) {
          await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
          await this.ensureBuvid(true);
          continue;
        }
        throw err;
      }
    }
    if (json.code !== 0) {
      throw new Error(`Channel fetch failed (${json.code}): ${json.message || 'error'}`);
    }
    const archives = Array.isArray(json.data?.archives) ? json.data.archives : [];
    const total = Number(json.data?.page?.total || archives.length);
    const items = archives
      .filter((a) => a.bvid)
      .map((a) => ({
        bvid: a.bvid,
        aid: Number(a.aid || 0),
        mid: Number(a.upMid || uid),
        title: stripHtmlAndDecode(a.title),
        owner: '',
        duration: Number(a.duration || 0),
        durationText: formatDuration(a.duration || 0),
        playCount: Number(a.stat?.view || 0),
        created: Number(a.pubdate || 0),
      }));
    return {
      mid: uid,
      total,
      page: safePage,
      hasMore: safePage * 30 < total && items.length > 0,
      items,
    };
  }

  async getSubtitleTracks(bvid, cid) {
    const qs = await this.signWbi({ bvid, cid });
    const { json } = await this.fetchJson(`https://api.bilibili.com/x/player/wbi/v2?${qs}`);
    if (json.code !== 0) {
      throw new Error(`Subtitle tracks failed (${json.code}): ${json.message || 'error'}`);
    }
    const raw = Array.isArray(json.data?.subtitle?.subtitles) ? json.data.subtitle.subtitles : [];
    const tracks = raw
      .filter((s) => s.subtitle_url)
      .map((s) => {
        const rawUrl = String(s.subtitle_url).trim();
        const url = rawUrl.startsWith('//') ? `https:${rawUrl}` : rawUrl;
        return {
          lan: String(s.lan || 'unknown'),
          lanDoc: stripHtmlAndDecode(s.lan_doc || s.lan || 'Subtitle'),
          url,
        };
      });

    const priority = ['zh-CN', 'zh-Hans', 'ai-zh', 'zh-HK', 'zh-TW', 'en-US'];
    tracks.sort((a, b) => {
      const ia = priority.indexOf(a.lan);
      const ib = priority.indexOf(b.lan);
      return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
    });
    return tracks;
  }

  async getSubtitles(bvid, cid, preferredLan = '') {
    const tracks = await this.getSubtitleTracks(bvid, cid);
    if (tracks.length === 0) {
      return { tracks: [], activeLan: '', cues: [] };
    }
    const chosen = (preferredLan && tracks.find((t) => t.lan === preferredLan)) || tracks[0];
    const parsedUrl = new URL(chosen.url);
    if (
      parsedUrl.protocol !== 'https:' ||
      (!parsedUrl.hostname.endsWith('.hdslb.com') && !parsedUrl.hostname.endsWith('.bilibili.com'))
    ) {
      throw new Error(`Untrusted subtitle host: ${parsedUrl.hostname}`);
    }
    const { json } = await this.fetchJson(chosen.url);
    const body = Array.isArray(json?.body) ? json.body : [];
    const cues = body
      .map((c) => ({
        from: Number(c.from || 0),
        to: Number(c.to || 0),
        content: String(c.content || '').trim(),
      }))
      .filter((c) => c.content);
    return {
      tracks: tracks.map(({ lan, lanDoc }) => ({ lan, lanDoc })),
      activeLan: chosen.lan,
      cues,
    };
  }

  async getCloudHistory({ max = 0, viewAt = 0, ps = 30 } = {}) {
    this.requireAuth();
    const qs = new URLSearchParams({
      max: String(Number(max) || 0),
      view_at: String(Number(viewAt) || 0),
      ps: String(Math.min(30, Math.max(1, Number(ps) || 30))),
      type: 'archive',
    });
    const { json } = await this.fetchJson(
      `https://api.bilibili.com/x/web-interface/history/cursor?${qs.toString()}`,
    );
    if (json.code !== 0) {
      throw new Error(`Cloud history failed (${json.code}): ${json.message || 'error'}`);
    }
    const list = Array.isArray(json.data?.list) ? json.data.list : [];
    const items = list
      .filter((item) => item?.history?.bvid)
      .map((item) => ({
        bvid: item.history.bvid,
        aid: Number(item.history.oid || 0),
        cid: Number(item.history.cid || 0),
        mid: Number(item.author_mid || 0),
        title: stripHtmlAndDecode(item.title),
        owner: stripHtmlAndDecode(item.author_name || ''),
        duration: Number(item.duration || 0),
        durationText: formatDuration(item.duration || 0),
        progress: Number(item.progress ?? 0),
        viewAt: Number(item.view_at || 0),
      }));
    const cursor = {
      max: Number(json.data?.cursor?.max || 0),
      viewAt: Number(json.data?.cursor?.view_at || 0),
    };
    return {
      items,
      cursor,
      hasMore: items.length > 0 && cursor.max > 0,
    };
  }

  async reportHistoryProgress({ aid, cid, progress }) {
    const s = this.storage.getSession();
    const csrf = s.cookies?.bili_jct || '';
    if (!s.cookies?.SESSDATA || !csrf || !aid || !cid) {
      return { synced: false };
    }
    const body = new URLSearchParams({
      aid: String(Number(aid)),
      cid: String(Number(cid)),
      progress: String(Math.max(0, Math.floor(Number(progress) || 0))),
      platform: 'web',
      csrf,
    });
    const { json } = await this.fetchJson('https://api.bilibili.com/x/v2/history/report', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });
    return { synced: json.code === 0, code: json.code };
  }

  async getRecommendedFeed(freshIdx = 1) {
    await this.ensureBuvid();
    const safeIdx = Math.max(1, Number(freshIdx) || 1);
    const runRcmd = async (forceRefresh) => {
      const qs = await this.signWbi(
        { ps: 20, fresh_idx: safeIdx, fresh_type: 4, feed_version: 'V8' },
        forceRefresh,
      );
      const { json } = await this.fetchJson(
        `https://api.bilibili.com/x/web-interface/wbi/index/top/feed/rcmd?${qs}`,
      );
      return json;
    };

    let json = await runRcmd(false);
    if (json.code === -412 || json.code === -352 || json.code === -403) {
      json = await runRcmd(true);
    }
    if (json.code !== 0) {
      throw new Error(`Recommended feed failed (${json.code}): ${json.message || 'error'}`);
    }

    const raw = Array.isArray(json.data?.item) ? json.data.item : [];
    const items = raw
      .filter((it) => it?.bvid && it.goto !== 'ad')
      .map((it) => ({
        bvid: it.bvid,
        aid: Number(it.id || 0),
        cid: Number(it.cid || 0),
        mid: Number(it.owner?.mid || 0),
        title: stripHtmlAndDecode(it.title),
        owner: stripHtmlAndDecode(it.owner?.name || ''),
        duration: Number(it.duration || 0),
        durationText: formatDuration(it.duration || 0),
        playCount: Number(it.stat?.view || 0),
      }));

    return { items, freshIdx: safeIdx };
  }

  async getComments(aid, { mode = 3, next = 0 } = {}) {
    const oid = Number(aid);
    if (!oid) throw new Error('Invalid video aid');
    await this.ensureBuvid();
    const safeMode = Number(mode) === 2 ? 2 : 3;
    const safeNext = Math.max(0, Number(next) || 0);

    const runComments = async (forceRefresh) => {
      const qs = await this.signWbi(
        { type: 1, oid, mode: safeMode, next: safeNext, ps: 20 },
        forceRefresh,
      );
      const { json } = await this.fetchJson(
        `https://api.bilibili.com/x/v2/reply/wbi/main?${qs}`,
      );
      return json;
    };

    let json = await runComments(false);
    if (json.code === -412 || json.code === -352 || json.code === -403) {
      json = await runComments(true);
    }
    if (json.code !== 0) {
      throw new Error(`Comments failed (${json.code}): ${json.message || 'error'}`);
    }

    const rawReplies = Array.isArray(json.data?.replies) ? json.data.replies : [];
    const items = rawReplies.map((r) => ({
      rpid: String(r.rpid_str || r.rpid || ''),
      uname: stripHtmlAndDecode(r.member?.uname || 'anon'),
      mid: Number(r.mid || r.member?.mid || 0),
      like: Number(r.like || 0),
      timeDesc: stripHtmlAndDecode(r.reply_control?.time_desc || ''),
      message: String(r.content?.message || '').trim(),
      replies: (Array.isArray(r.replies) ? r.replies.slice(0, 2) : []).map((sub) => ({
        uname: stripHtmlAndDecode(sub.member?.uname || 'anon'),
        like: Number(sub.like || 0),
        message: String(sub.content?.message || '').trim(),
      })),
    }));

    return {
      items,
      next: Number(json.data?.cursor?.next || 0),
      isEnd: Boolean(json.data?.cursor?.is_end),
      total: Number(json.data?.cursor?.all_count || items.length),
    };
  }

  async checkLiked(aid) {
    if (!this.getAuthStatus().loggedIn || !aid) return false;
    try {
      const { json } = await this.fetchJson(
        `https://api.bilibili.com/x/web-interface/archive/has/like?aid=${encodeURIComponent(
          Number(aid),
        )}`,
      );
      return json.code === 0 && Number(json.data) === 1;
    } catch {
      return false;
    }
  }

  async likeVideo(aid, like = true) {
    this.requireAuth();
    const csrf = this.storage.getSession().cookies?.bili_jct || '';
    if (!csrf) throw new Error('Missing CSRF token; re-login via QR');
    const body = new URLSearchParams({
      aid: String(Number(aid)),
      like: like ? '1' : '2',
      csrf,
    });
    const { json } = await this.fetchJson('https://api.bilibili.com/x/web-interface/archive/like', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });
    if (json.code !== 0 && json.code !== 65006) {
      throw new Error(`Like failed (${json.code}): ${json.message || 'error'}`);
    }
    return { liked: Boolean(like), code: json.code };
  }

  async addToWatchLater(bvid) {
    this.requireAuth();
    const csrf = this.storage.getSession().cookies?.bili_jct || '';
    if (!csrf) throw new Error('Missing CSRF token; re-login via QR');
    const body = new URLSearchParams({
      bvid: String(bvid),
      csrf,
    });
    const { json } = await this.fetchJson('https://api.bilibili.com/x/v2/history/toview/add', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });
    if (json.code !== 0) {
      throw new Error(`Add to watch later failed (${json.code}): ${json.message || 'error'}`);
    }
    return { added: true, code: json.code };
  }
}
