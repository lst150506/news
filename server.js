/* 时政汇总帖子本 —— 局域网共享服务（仅用 Node 内置模块） */
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, 'data');
const STATE_FILE = path.join(DATA_DIR, 'state.json');
const VIDEO_DIR = path.join(DATA_DIR, 'videos');
const FILE_DIR = path.join(DATA_DIR, 'files');
const PROFILE_DIR = path.join(ROOT, 'i');
const PROFILE_TMPL = path.join(PROFILE_DIR, '_template.html');
const PORT = Number(process.env.PORT || 8765);
const MAX_JSON = 40 * 1024 * 1024;
const MAX_VIDEO = 210 * 1024 * 1024;
const MAX_FILE = 210 * 1024 * 1024;

/* 共享的数据键；会话保持设备独立，每台设备自己登录 */
const SHARED = [
  'shizheng.users.v1',
  'shizheng.posts.v1',
  'shizheng.views.v1',
  'shizheng.likes.v1',
  'shizheng.follows.v1',
  'shizheng.comments.v1',
  'shizheng.favorites.v1',
  'shizheng.chats.v1',
  'shizheng.blocks.v1',
  'shizheng.fspecial.v1',
  'shizheng.fgroups.v1',
  'shizheng.notifs.v1',
  'shizheng.reports.v1',
  'shizheng.drafts.v1',
  'shizheng.reviews.v1',
  'shizheng.emojis.v1'
];

fs.mkdirSync(VIDEO_DIR, { recursive: true });
fs.mkdirSync(FILE_DIR, { recursive: true });
fs.mkdirSync(PROFILE_DIR, { recursive: true });

let state = { rev: 0, data: {} };
try {
  const parsed = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
  if (parsed && typeof parsed === 'object') {
    state = {
      rev: Number(parsed.rev) || 0,
      data: (parsed.data && typeof parsed.data === 'object') ? parsed.data : {}
    };
  }
} catch (e) { /* 首次运行 */ }

let writeTimer = null;
function persist() {
  clearTimeout(writeTimer);
  writeTimer = setTimeout(() => {
    try {
      const tmp = STATE_FILE + '.tmp';
      fs.writeFileSync(tmp, JSON.stringify(state));
      fs.renameSync(tmp, STATE_FILE);
    } catch (e) { console.error('[保存失败]', e.message); }
  }, 150);
}
function flush() {
  clearTimeout(writeTimer);
  try { fs.writeFileSync(STATE_FILE, JSON.stringify(state)); } catch (e) {}
}
process.on('SIGINT', () => { flush(); process.exit(0); });
process.on('SIGTERM', () => { flush(); process.exit(0); });

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', c => {
      size += c.length;
      if (size > limit) { reject(new Error('请求体过大')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}
function json(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif',
  '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime'
};
const safeId = id => (/^[A-Za-z0-9_-]{1,80}$/.test(id) ? id : null);
const videoFile = id => path.join(VIDEO_DIR, id);
const videoMeta = id => path.join(VIDEO_DIR, id + '.json');
const attachmentFile = id => path.join(FILE_DIR, id);
const attachmentMeta = id => path.join(FILE_DIR, id + '.json');

const server = http.createServer(async (req, res) => {
  let p, url;
  try { url = new URL(req.url, 'http://localhost'); p = decodeURIComponent(url.pathname); }
  catch (e) { return json(res, 400, { error: 'bad url' }); }

  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-File-Name');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,DELETE,OPTIONS');
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }

  try {
    /* 拉取状态：带 rev 且未变化时空响应，避免轮询传输大图片数据 */
    if (p === '/api/state' && req.method === 'GET') {
      const rev = Number(url.searchParams.get('rev') || 0);
      if (rev && rev === state.rev) return json(res, 200, { rev: state.rev, unchanged: true });
      return json(res, 200, { rev: state.rev, data: state.data });
    }

    /* 推送状态：只接受白名单键，按 key 合并 */
    if (p === '/api/state' && req.method === 'POST') {
      const body = JSON.parse((await readBody(req, MAX_JSON)).toString('utf8'));
      if (!body || !body.data || typeof body.data !== 'object') return json(res, 400, { error: 'invalid body' });
      let changed = 0;
      Object.keys(body.data).forEach(k => {
        if (SHARED.indexOf(k) < 0) return;
        /* 账号数据按账号名合并，防止多页面并发推送整表覆盖导致账号丢失；
           带 deleted:true 的是注销墓碑，收到后物理删除 */
        if (k === 'shizheng.users.v1') {
          const cur = state.data[k] || {};
          const inc = body.data[k] || {};
          Object.keys(inc).forEach(name => {
            const u = inc[name];
            if (u && u.deleted) delete cur[name];
            else cur[name] = u;
          });
          if (JSON.stringify(cur) !== JSON.stringify(state.data[k])) { state.data[k] = cur; changed++; }
        } else if (JSON.stringify(state.data[k]) !== JSON.stringify(body.data[k])) {
          state.data[k] = body.data[k];
          changed++;
        }
      });
      if (changed) { state.rev++; persist(); }
      return json(res, 200, { ok: true, rev: state.rev, changed });
    }

    /* 视频文件：上传 / 下载 / 删除 */
    if (p.indexOf('/api/video/') === 0) {
      const id = safeId(p.slice('/api/video/'.length));
      if (!id) return json(res, 400, { error: 'bad id' });
      const f = videoFile(id);
      if (req.method === 'GET') {
        if (!fs.existsSync(f)) return json(res, 404, { error: 'not found' });
        let type = 'application/octet-stream';
        try { type = JSON.parse(fs.readFileSync(videoMeta(id), 'utf8')).type || type; } catch (e) {}
        const stat = fs.statSync(f);
        const range = req.headers.range && /bytes=(\d+)-(\d*)/.exec(req.headers.range);
        if (range) {
          const start = Number(range[1]);
          const end = range[2] ? Number(range[2]) : stat.size - 1;
          if (start < stat.size && end >= start) {
            res.writeHead(206, {
              'Content-Type': type, 'Accept-Ranges': 'bytes',
              'Content-Range': 'bytes ' + start + '-' + end + '/' + stat.size,
              'Content-Length': end - start + 1
            });
            return fs.createReadStream(f, { start, end }).pipe(res);
          }
        }
        res.writeHead(200, { 'Content-Type': type, 'Content-Length': stat.size, 'Accept-Ranges': 'bytes' });
        return fs.createReadStream(f).pipe(res);
      }
      if (req.method === 'POST') {
        const buf = await readBody(req, MAX_VIDEO);
        const type = String(req.headers['content-type'] || 'application/octet-stream').split(';')[0];
        fs.writeFileSync(f, buf);
        fs.writeFileSync(videoMeta(id), JSON.stringify({ type, size: buf.length, at: Date.now() }));
        return json(res, 200, { ok: true, size: buf.length });
      }
      if (req.method === 'DELETE') {
        try { fs.unlinkSync(f); } catch (e) {}
        try { fs.unlinkSync(videoMeta(id)); } catch (e) {}
        return json(res, 200, { ok: true });
      }
    }

    /* 通用附件：任意格式文件，上传 / 下载 / 删除 */
    if (p.indexOf('/api/file/') === 0) {
      const id = safeId(p.slice('/api/file/'.length));
      if (!id) return json(res, 400, { error: 'bad id' });
      const f = attachmentFile(id);
      if (req.method === 'GET' || req.method === 'HEAD') {
        if (!fs.existsSync(f)) return json(res, 404, { error: 'not found' });
        let meta = {};
        try { meta = JSON.parse(fs.readFileSync(attachmentMeta(id), 'utf8')) || {}; } catch (e) {}
        const name = String(meta.name || '文件').replace(/[\r\n]/g, '_');
        const ascii = name.replace(/[^\x20-\x7E]/g, '_').replace(/["\\]/g, '_');
        const disposition = (url.searchParams.get('inline') === '1' ? 'inline' : 'attachment') +
          "; filename=\"" + ascii + "\"; filename*=UTF-8''" + encodeURIComponent(name);
        const stat = fs.statSync(f);
        res.writeHead(200, {
          'Content-Type': meta.type || 'application/octet-stream',
          'Content-Length': stat.size,
          'Cache-Control': 'no-store',
          'Content-Disposition': disposition
        });
        if (req.method === 'HEAD') return res.end();
        return fs.createReadStream(f).pipe(res);
      }
      if (req.method === 'POST') {
        const buf = await readBody(req, MAX_FILE);
        let name = '文件';
        try { name = decodeURIComponent(String(req.headers['x-file-name'] || '')) || '文件'; } catch (e) {}
        name = name.replace(/[\\/:*?"<>|]/g, '_').slice(0, 180);
        const type = String(req.headers['content-type'] || 'application/octet-stream').split(';')[0];
        fs.writeFileSync(f, buf);
        fs.writeFileSync(attachmentMeta(id), JSON.stringify({ name, type, size: buf.length, at: Date.now() }));
        return json(res, 200, { ok: true, size: buf.length, name, type });
      }
      if (req.method === 'DELETE') {
        try { fs.unlinkSync(f); } catch (e) {}
        try { fs.unlinkSync(attachmentMeta(id)); } catch (e) {}
        return json(res, 200, { ok: true });
      }
    }

    /* 个人主页：按用户 ID 生成 i/[id].html（已存在的不覆盖） */
    if (p === '/api/profile' && req.method === 'POST') {
      const body = JSON.parse((await readBody(req, MAX_JSON)).toString('utf8'));
      const arr = Array.isArray(body.users) ? body.users : (body.id ? [{ id: body.id, uid: body.uid }] : []);
      const force = body.force === true;
      if (!arr.length) return json(res, 400, { error: 'invalid body' });
      let tpl;
      try { tpl = fs.readFileSync(PROFILE_TMPL, 'utf8'); }
      catch (e) { return json(res, 500, { error: 'profile template missing' }); }
      let created = 0;
      arr.forEach(x => {
        const id = safeId(String((x && x.id) || ''));
        const uid = String((x && x.uid) || '');
        if (!id || !/^[A-Za-z0-9_]{1,32}$/.test(uid)) return;
        const file = path.join(PROFILE_DIR, id + '.html');
        if (fs.existsSync(file) && !force) return;
        fs.writeFileSync(file, tpl.replace(/__VIEW_ID__/g, id).replace(/__VIEW_UID__/g, uid));
        created++;
      });
      return json(res, 200, { ok: true, created });
    }

    /* 静态页面 */
    if (req.method === 'GET' || req.method === 'HEAD') {
      if (p === '/favicon.ico') { res.writeHead(204); return res.end(); }
      const rel = p === '/' ? '/index.html' : p;
      const file = path.join(ROOT, path.normalize(rel).replace(/^([\\/])+/, ''));
      if (file.indexOf(ROOT) !== 0) return json(res, 403, { error: 'forbidden' });
      if (!fs.existsSync(file) || !fs.statSync(file).isFile()) return json(res, 404, { error: 'not found' });
      res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
      if (req.method === 'HEAD') return res.end();
      return fs.createReadStream(file).pipe(res);
    }

    json(res, 404, { error: 'not found' });
  } catch (e) {
    console.error('[请求错误]', e.message);
    if (!res.headersSent) json(res, 500, { error: e.message });
  }
});

server.listen(PORT, '0.0.0.0', () => {
  const ips = [];
  Object.values(os.networkInterfaces()).forEach(list => (list || []).forEach(n => {
    if (n.family === 'IPv4' && !n.internal && ips.indexOf(n.address) < 0) ips.push(n.address);
  }));
  console.log('=== 时政汇总帖子本 局域网服务已启动 ===');
  console.log('本机访问: http://localhost:' + PORT);
  ips.forEach(ip => console.log('局域网访问: http://' + ip + ':' + PORT));
  console.log('数据文件: ' + STATE_FILE);
  console.log('按 Ctrl+C 停止服务（数据会自动保存）');
});
