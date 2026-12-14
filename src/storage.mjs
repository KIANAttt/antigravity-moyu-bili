import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const DEFAULT_SETTINGS = {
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
};

function resolveDataDir(argv) {
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg.startsWith('--data-dir=')) {
      const val = arg.slice('--data-dir='.length).trim();
      if (val && !val.includes('${PLUGIN_DATA}')) return path.resolve(val);
    } else if (arg === '--data-dir' && argv[i + 1]) {
      const val = argv[i + 1].trim();
      if (val && !val.includes('${PLUGIN_DATA}')) return path.resolve(val);
    }
  }
  return path.resolve(__dirname, '..', '.data');
}

export class Storage {
  constructor(argv = process.argv.slice(2)) {
    this.dataDir = resolveDataDir(argv);
    fs.mkdirSync(this.dataDir, { recursive: true });
    this.sessionFile = path.join(this.dataDir, 'session.json');
    this.settingsFile = path.join(this.dataDir, 'settings.json');
    this.historyFile = path.join(this.dataDir, 'history.json');
    this.playbackFile = path.join(this.dataDir, 'playback.json');
  }

  readJson(filePath, fallback) {
    try {
      if (!fs.existsSync(filePath)) return fallback;
      const raw = fs.readFileSync(filePath, 'utf8');
      return JSON.parse(raw);
    } catch {
      return fallback;
    }
  }

  writeJsonAtomic(filePath, data) {
    const tmp = `${filePath}.tmp.${process.pid}.${crypto.randomBytes(4).toString('hex')}`;
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tmp, filePath);
  }

  getSession() {
    const s = this.readJson(this.sessionFile, {});
    return {
      cookies: s.cookies && typeof s.cookies === 'object' ? s.cookies : {},
      uname: s.uname || '',
      mid: s.mid || 0,
      buvid3: s.buvid3 || '',
      buvid4: s.buvid4 || '',
    };
  }

  saveSession(patch) {
    const next = { ...this.getSession(), ...patch };
    this.writeJsonAtomic(this.sessionFile, next);
    return next;
  }

  clearAuth() {
    const current = this.getSession();
    const next = {
      cookies: {},
      uname: '',
      mid: 0,
      buvid3: current.buvid3 || '',
      buvid4: current.buvid4 || '',
    };
    this.writeJsonAtomic(this.sessionFile, next);
    return next;
  }

  getSettings() {
    const saved = this.readJson(this.settingsFile, {});
    const merged = { ...DEFAULT_SETTINGS, ...saved };
    if (saved.syncCloudHistory === undefined && saved.subtitleFontSize === 12) {
      merged.subtitleFontSize = DEFAULT_SETTINGS.subtitleFontSize;
    }
    return merged;
  }

  saveSettings(patch) {
    const merged = { ...this.getSettings(), ...patch };
    const sanitized = {
      opacity: clampNumber(merged.opacity, 0.15, 1, DEFAULT_SETTINGS.opacity),
      brightness: clampNumber(merged.brightness, 0.15, 1.2, DEFAULT_SETTINGS.brightness),
      saturation: clampNumber(merged.saturation, 0, 1.2, DEFAULT_SETTINGS.saturation),
      playerHeight: Math.round(clampNumber(merged.playerHeight, 120, 420, DEFAULT_SETTINGS.playerHeight)),
      audioOnly: Boolean(merged.audioOnly),
      autoHideOnLeave: Boolean(merged.autoHideOnLeave),
      preferQuality: [32, 64, 80].includes(Number(merged.preferQuality))
        ? Number(merged.preferQuality)
        : DEFAULT_SETTINGS.preferQuality,
      subtitleMode: ['bar', 'overlay', 'off'].includes(merged.subtitleMode)
        ? merged.subtitleMode
        : DEFAULT_SETTINGS.subtitleMode,
      subtitleFontSize: Math.round(
        clampNumber(merged.subtitleFontSize, 12, 24, DEFAULT_SETTINGS.subtitleFontSize),
      ),
      autoNext: Boolean(merged.autoNext),
      volume: clampNumber(merged.volume, 0, 1, DEFAULT_SETTINGS.volume),
      muted: Boolean(merged.muted),
      syncCloudHistory: Boolean(merged.syncCloudHistory),
      bossTheme: ['build', 'k8s', 'git'].includes(merged.bossTheme)
        ? merged.bossTheme
        : DEFAULT_SETTINGS.bossTheme,
    };
    this.writeJsonAtomic(this.settingsFile, sanitized);
    return sanitized;
  }

  getHistory() {
    const list = this.readJson(this.historyFile, []);
    return Array.isArray(list) ? list : [];
  }

  recordHistory(item) {
    if (!item?.bvid) return this.getHistory();
    const list = this.getHistory().filter((x) => x.bvid !== item.bvid);
    const prev = this.getHistory().find((x) => x.bvid === item.bvid);
    const entry = {
      bvid: item.bvid,
      aid: Number(item.aid || prev?.aid || 0),
      cid: item.cid || prev?.cid || 0,
      mid: Number(item.mid || prev?.mid || 0),
      title: item.title || prev?.title || item.bvid,
      owner: item.owner || prev?.owner || '',
      duration: Number(item.duration || prev?.duration || 0),
      durationText: item.durationText || prev?.durationText || '',
      progress: Number(item.progress ?? prev?.progress ?? 0),
      updatedAt: Date.now(),
    };
    const next = [entry, ...list].slice(0, 60);
    this.writeJsonAtomic(this.historyFile, next);
    return next;
  }

  updateProgress(bvid, cid, time, duration) {
    if (!bvid) return null;
    const list = this.getHistory();
    const idx = list.findIndex((x) => x.bvid === bvid);
    const progress = Math.max(0, Math.floor(Number(time) || 0));
    const dur = Math.max(0, Math.floor(Number(duration) || 0));
    let updated = null;
    if (idx >= 0) {
      list[idx] = {
        ...list[idx],
        cid: cid || list[idx].cid,
        progress,
        duration: dur || list[idx].duration,
        updatedAt: Date.now(),
      };
      this.writeJsonAtomic(this.historyFile, list);
      updated = list[idx];
    }
    const last = this.getLastPlayback();
    if (last && last.bvid === bvid) {
      this.saveLastPlayback({
        cid: cid || last.cid,
        progress,
        duration: dur || last.duration,
      });
    }
    return updated;
  }

  getLastPlayback() {
    const p = this.readJson(this.playbackFile, null);
    if (!p || typeof p !== 'object' || !p.bvid) return null;
    return {
      bvid: String(p.bvid),
      aid: Number(p.aid || 0),
      cid: Number(p.cid || 0),
      mid: Number(p.mid || 0),
      title: String(p.title || p.bvid),
      owner: String(p.owner || ''),
      duration: Number(p.duration || 0),
      progress: Number(p.progress || 0),
      updatedAt: Number(p.updatedAt || 0),
    };
  }

  saveLastPlayback(patch) {
    if (!patch || typeof patch !== 'object') return this.getLastPlayback();
    const prev = this.getLastPlayback();
    const base = prev && (!patch.bvid || prev.bvid === patch.bvid) ? prev : {};
    const next = {
      bvid: String(patch.bvid || base.bvid || ''),
      aid: Number(patch.aid ?? base.aid ?? 0),
      cid: Number(patch.cid ?? base.cid ?? 0),
      mid: Number(patch.mid ?? base.mid ?? 0),
      title: String(patch.title ?? base.title ?? ''),
      owner: String(patch.owner ?? base.owner ?? ''),
      duration: Number(patch.duration ?? base.duration ?? 0),
      progress: Math.max(0, Math.floor(Number(patch.progress ?? base.progress ?? 0))),
      updatedAt: Date.now(),
    };
    if (!next.bvid) return null;
    this.writeJsonAtomic(this.playbackFile, next);
    return next;
  }

  clearLastPlayback() {
    try {
      if (fs.existsSync(this.playbackFile)) fs.unlinkSync(this.playbackFile);
    } catch {
      // ignore unlink errors
    }
    return null;
  }
}

function clampNumber(val, min, max, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}
