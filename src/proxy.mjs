import http from 'node:http';
import crypto from 'node:crypto';
import { Readable } from 'node:stream';
import { USER_AGENT } from './bili.mjs';

const MAX_STREAMS = 120;

export class MediaProxy {
  constructor() {
    this.token = crypto.randomBytes(24).toString('hex');
    this.streams = new Map();
    this.server = null;
    this.origin = '';
  }

  async start() {
    if (this.server) return this.origin;
    this.server = http.createServer((req, res) => {
      this.handleRequest(req, res).catch((err) => {
        if (!res.headersSent) {
          res.writeHead(502, { 'Content-Type': 'text/plain' });
        }
        res.end(`Proxy error: ${err?.message || 'unknown'}`);
      });
    });

    await new Promise((resolve, reject) => {
      this.server.once('error', reject);
      this.server.listen(0, '127.0.0.1', () => {
        const addr = this.server.address();
        this.origin = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
    return this.origin;
  }

  async stop() {
    if (!this.server) return;
    const srv = this.server;
    this.server = null;
    await new Promise((resolve) => srv.close(() => resolve()));
  }

  registerStream(urls) {
    if (!this.origin) throw new Error('MediaProxy not started');
    const list = (Array.isArray(urls) ? urls : [urls]).filter(Boolean);
    if (list.length === 0) return '';

    const id = crypto.randomBytes(12).toString('hex');
    if (this.streams.size >= MAX_STREAMS) {
      const oldestKey = this.streams.keys().next().value;
      if (oldestKey) this.streams.delete(oldestKey);
    }
    this.streams.set(id, { urls: list, createdAt: Date.now() });
    return `${this.origin}/stream?id=${id}&token=${this.token}`;
  }

  async handleRequest(req, res) {
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
      'Access-Control-Allow-Headers': 'Range, Content-Type',
      'Access-Control-Expose-Headers': 'Content-Range, Content-Length, Accept-Ranges',
    };

    if (req.method === 'OPTIONS') {
      res.writeHead(204, corsHeaders);
      res.end();
      return;
    }

    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, corsHeaders);
      res.end('Method not allowed');
      return;
    }

    const reqUrl = new URL(req.url || '/', this.origin);
    if (reqUrl.pathname !== '/stream') {
      res.writeHead(404, corsHeaders);
      res.end('Not found');
      return;
    }

    const token = reqUrl.searchParams.get('token');
    const id = reqUrl.searchParams.get('id');
    if (token !== this.token || !id || !this.streams.has(id)) {
      res.writeHead(403, corsHeaders);
      res.end('Forbidden or expired stream');
      return;
    }

    const entry = this.streams.get(id);
    const ac = new AbortController();
    req.on('close', () => ac.abort());

    const upstreamHeaders = {
      'User-Agent': USER_AGENT,
      Referer: 'https://www.bilibili.com/',
      Origin: 'https://www.bilibili.com',
    };
    if (req.headers.range) {
      upstreamHeaders.Range = req.headers.range;
    }

    let upstreamRes = null;
    let lastStatus = 502;
    for (const candidateUrl of entry.urls) {
      if (ac.signal.aborted) return;
      try {
        const resp = await fetch(candidateUrl, {
          method: req.method,
          headers: upstreamHeaders,
          signal: ac.signal,
        });
        if (resp.ok || resp.status === 206) {
          upstreamRes = resp;
          break;
        }
        lastStatus = resp.status;
        await resp.body?.cancel?.().catch(() => {});
      } catch (err) {
        if (ac.signal.aborted) return;
        console.error('[proxy] upstream candidate failed:', err?.message || err);
      }
    }

    if (!upstreamRes) {
      res.writeHead(lastStatus, corsHeaders);
      res.end('Upstream media unavailable');
      return;
    }

    const outHeaders = { ...corsHeaders };
    for (const h of ['content-type', 'content-length', 'content-range', 'accept-ranges', 'cache-control']) {
      const val = upstreamRes.headers.get(h);
      if (val) outHeaders[h] = val;
    }
    if (!outHeaders['accept-ranges']) outHeaders['accept-ranges'] = 'bytes';

    res.writeHead(upstreamRes.status, outHeaders);
    if (req.method === 'HEAD' || !upstreamRes.body) {
      res.end();
      return;
    }

    const nodeStream = Readable.fromWeb(upstreamRes.body);
    nodeStream.on('error', () => {
      if (!res.destroyed) res.destroy();
    });
    res.on('close', () => {
      nodeStream.destroy();
      ac.abort();
    });
    nodeStream.pipe(res);
  }
}
