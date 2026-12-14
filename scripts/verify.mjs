import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const root = path.resolve(import.meta.dirname, '..');
const appHtmlPath = path.join(root, 'dist', 'app.html');
const serverJsPath = path.join(root, 'dist', 'server.mjs');

assert.ok(fs.existsSync(appHtmlPath), 'dist/app.html must exist');
assert.ok(fs.existsSync(serverJsPath), 'dist/server.mjs must exist');
const html = fs.readFileSync(appHtmlPath, 'utf8');
assert.ok(html.length > 1000 && Buffer.byteLength(html, 'utf8') < 10 * 1024 * 1024, 'dist/app.html size valid');
assert.ok(!/<script[^>]+src=/i.test(html), 'dist/app.html must not contain external <script src>');
assert.ok(!/<link[^>]+href=/i.test(html), 'dist/app.html must not contain external <link href>');
console.log('[verify] bundle checks passed');

const tmpDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'build-logs-verify-'));
const transport = new StdioClientTransport({
  command: 'node',
  args: [serverJsPath, `--data-dir=${tmpDataDir}`],
  stderr: 'pipe',
});

const client = new Client({ name: 'build-logs-verifier', version: '1.0.0' }, { capabilities: {} });

try {
  await client.connect(transport);
  console.log('[verify] MCP initialized');

  const resList = await client.listResources();
  const appRes = resList.resources.find((r) => r.uri === 'ui://build-logs/app.html');
  assert.ok(appRes, 'ui://build-logs/app.html must be in resources/list');
  assert.equal(appRes.mimeType, 'text/html;profile=mcp-app');
  const csp = appRes._meta?.ui?.csp;
  assert.ok(csp?.resourceDomains?.[0]?.startsWith('http://127.0.0.1:'), 'CSP resourceDomains includes proxy origin');
  assert.ok(csp?.frameDomains?.includes('https://player.bilibili.com'), 'CSP frameDomains includes player.bilibili.com');

  const readRes = await client.readResource({ uri: 'ui://build-logs/app.html' });
  assert.ok(readRes.contents?.[0]?.text?.includes('<div id="app"></div>'), 'resources/read returns app HTML');
  console.log('[verify] resource checks passed:', csp.resourceDomains[0]);

  const toolsList = await client.listTools();
  const openTool = toolsList.tools.find((t) => t.name === 'open_build_logs');
  assert.ok(openTool, 'open_build_logs tool exists');
  assert.equal(openTool._meta?.['com.google.antigravity/ui']?.entrypoints?.[0]?.type, 'aux_pane');
  assert.equal(openTool._meta?.['com.google.antigravity/ui']?.entrypoints?.[0]?.title, 'Build Logs');

  const appOnlyTools = toolsList.tools.filter((t) => t.name.startsWith('app_'));
  assert.equal(appOnlyTools.length, 20, 'expected 20 app_* tools');
  for (const t of appOnlyTools) {
    assert.deepEqual(t._meta?.ui?.visibility, ['app'], `${t.name} must have visibility: ["app"]`);
  }
  console.log('[verify] tool metadata checks passed');

  const openRes = await client.callTool({ name: 'open_build_logs', arguments: {} });
  assert.ok(!openRes.isError, 'open_build_logs({}) succeeds');
  assert.ok(openRes.content?.[0]?.text, 'open_build_logs returns content text');
  assert.ok(openRes.structuredContent?.settings, 'open_build_logs returns structuredContent.settings');
  assert.equal(openRes.structuredContent.settings.syncCloudHistory, true, 'syncCloudHistory defaults to true');
  assert.equal(openRes.structuredContent.settings.subtitleFontSize, 15, 'subtitleFontSize defaults to 15');
  console.log('[verify] open_build_logs({}) passed');

  const qrRes = await client.callTool({ name: 'app_qr_generate', arguments: {} });
  assert.ok(!qrRes.isError, `app_qr_generate succeeds: ${qrRes.content?.[0]?.text}`);
  assert.ok(qrRes.structuredContent?.qrcodeKey, 'qrcodeKey returned');
  assert.ok(qrRes.structuredContent?.qrDataUrl?.startsWith('data:image/png;base64,'), 'qrDataUrl is PNG data URL');
  console.log('[verify] app_qr_generate passed');

  const searchRes = await client.callTool({
    name: 'app_search',
    arguments: { query: 'TypeScript 教程', page: 1 },
  });
  assert.ok(!searchRes.isError, `app_search succeeds: ${searchRes.content?.[0]?.text}`);
  const firstItem = searchRes.structuredContent?.items?.[0];
  assert.ok(firstItem?.bvid, 'app_search returned at least one bvid');
  console.log(`[verify] app_search passed (${searchRes.structuredContent.items.length} items, first=${firstItem.bvid})`);

  const playRes = await client.callTool({
    name: 'app_resolve_video',
    arguments: { bvid: firstItem.bvid },
  });
  assert.ok(!playRes.isError, `app_resolve_video succeeds: ${playRes.content?.[0]?.text}`);
  const videoUrl = playRes.structuredContent?.play?.videoUrl;
  assert.ok(videoUrl?.startsWith('http://127.0.0.1:'), 'proxy videoUrl returned');

  const mediaResp = await fetch(videoUrl, {
    headers: { Range: 'bytes=0-65535' },
  });
  assert.ok(mediaResp.status === 206 || mediaResp.status === 200, `proxy returned ${mediaResp.status}`);
  const buf = await mediaResp.arrayBuffer();
  assert.ok(buf.byteLength > 0, 'proxy streamed non-empty video bytes');
  console.log(`[verify] proxy Range stream passed (HTTP ${mediaResp.status}, ${buf.byteLength} bytes)`);

  const uploaderMid = playRes.structuredContent?.info?.mid;
  assert.ok(uploaderMid > 0, 'resolved video includes uploader mid');
  await new Promise((r) => setTimeout(r, 350));
  const spaceRes = await client.callTool({
    name: 'app_get_space_videos',
    arguments: { mid: uploaderMid, page: 1, order: 'pubdate' },
  });
  assert.ok(!spaceRes.isError, `app_get_space_videos succeeds: ${spaceRes.content?.[0]?.text}`);
  assert.ok(Array.isArray(spaceRes.structuredContent?.items), 'space videos items array');
  console.log(
    `[verify] app_get_space_videos passed (${spaceRes.structuredContent.channel?.name}, ${spaceRes.structuredContent.items.length} items)`,
  );

  const subRes = await client.callTool({
    name: 'app_get_subtitles',
    arguments: { bvid: firstItem.bvid, cid: playRes.structuredContent.cid },
  });
  assert.ok(!subRes.isError, `app_get_subtitles succeeds: ${subRes.content?.[0]?.text}`);
  assert.ok(Array.isArray(subRes.structuredContent?.tracks), 'subtitles tracks array');
  assert.ok(Array.isArray(subRes.structuredContent?.cues), 'subtitles cues array');
  console.log(
    `[verify] app_get_subtitles passed (tracks=${subRes.structuredContent.tracks.length}, cues=${subRes.structuredContent.cues.length})`,
  );

  const saveRes = await client.callTool({
    name: 'app_save_progress',
    arguments: {
      bvid: firstItem.bvid,
      cid: playRes.structuredContent.cid,
      time: 42,
      duration: 300,
      syncCloud: false,
    },
  });
  assert.ok(!saveRes.isError, 'app_save_progress succeeds');

  const reopenRes = await client.callTool({ name: 'open_build_logs', arguments: {} });
  assert.equal(reopenRes.structuredContent?.lastPlayback?.bvid, firstItem.bvid, 'lastPlayback restores bvid');
  assert.equal(reopenRes.structuredContent?.lastPlayback?.progress, 42, 'lastPlayback restores progress');

  const clearRes = await client.callTool({ name: 'app_clear_playback', arguments: {} });
  assert.equal(clearRes.structuredContent?.lastPlayback, null, 'app_clear_playback clears state');
  console.log('[verify] cross-conversation lastPlayback resume/clear checks passed');

  const rcmdRes = await client.callTool({ name: 'app_get_rcmd', arguments: { freshIdx: 1 } });
  assert.ok(!rcmdRes.isError, `app_get_rcmd succeeds: ${rcmdRes.content?.[0]?.text}`);
  assert.ok(rcmdRes.structuredContent?.items?.length > 0, 'rcmd returned video items');
  console.log(`[verify] app_get_rcmd passed (${rcmdRes.structuredContent.items.length} items)`);

  const cmtRes = await client.callTool({
    name: 'app_get_comments',
    arguments: { aid: playRes.structuredContent.info.aid, mode: 3, next: 0 },
  });
  assert.ok(!cmtRes.isError, `app_get_comments succeeds: ${cmtRes.content?.[0]?.text}`);
  assert.ok(Array.isArray(cmtRes.structuredContent?.items), 'comments items array');
  console.log(
    `[verify] app_get_comments passed (${cmtRes.structuredContent.items.length} items, total=${cmtRes.structuredContent.total})`,
  );
} finally {
  await client.close().catch(() => {});
  fs.rmSync(tmpDataDir, { recursive: true, force: true });
}
