/* 时政汇总帖子本 —— 局域网共享服务（仅用 Node 内置模块） */
const http = require('http');
const https = require('https');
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
  'shizheng.emojis.v1',
  'shizheng.elections.v1'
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

/* ===== 选举频道：服务端代理抓取（规避浏览器跨域），结果缓存 3 分钟 ===== */
const FETCH_CACHE = new Map();      // url -> { at, ok, text, error }
const FETCH_TTL = 3 * 60 * 1000;    // 每 3 分钟抓一次
let fetchBusy = false;
const FETCH_LIMIT = 3 * 1024 * 1024;

function htmlToText(html) {
  return String(html)
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<(br|\/p|\/div|\/tr|\/li|\/h[1-6]|\/section|\/article)[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/&amp;/gi, '&').replace(/&lt;/gi, '<').replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"').replace(/&#39;|&apos;/gi, "'")
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n')
    .trim()
    .slice(0, 120000);
}

/* ===== 选举要点提炼：只保留开票率 / 候选人 / 政党 / 得票率等关键信息 ===== */
const PARTY_WORDS = /(国民党|國民黨|民进党|民主進步黨|民進黨|亲民党|親民黨|台联|台聯|新党|新黨|时代力量|時代力量|民众党|民眾党|民眾黨|共产党|共產黨|共和党|共和黨|民主党|民主黨|工党|工黨|保守党|保守黨|自由党|自由黨|KMT|DPP|NPF|TSU|NPP|GOP|CDU|FDP|SPD|PfE|LFI|EELV|party|政黨|政党)/i;
const TURNOUT_WORDS = /(开票率|開票率|投票率|已开票|已開票|开票数|開票數|开票|開票|计票|計票|开票进度|開票進度|turnout)/i;
const EXPLAIN_WORDS = /(why\s|what is|how\s|means|guide|explain|methodology|editorial|privacy|terms|contact|about this|compiled and reviewed|data & methodology)/i;
const UPDATE_WORDS = /(更新|截至|统计时间|統計時間|updated|as of|last update)/i;
const tidy = s => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
const pctOf = s => { const m = String(s || '').match(/(\d{1,3}(?:\.\d+)?)\s*%/); return m ? m[1] + '%' : ''; };
const numOf = s => { const m = String(s || '').replace(/,/g, '').match(/(\d{2,})/); return m ? m[1] : ''; };
const linesOf = t => String(t || '').split(/[\r\n]+/).map(tidy).filter(Boolean);

function extractElectionFacts(html, text) {
  const facts = { turnout: '', turnoutLine: '', candidates: [], highlights: [], updated: '', brief: '' };
  const rawHtml = String(html || '');
  const lines = linesOf(text);
  const seen = new Set();

  /* 开票率 / 投票率 */
  for (const line of lines) {
    if (!TURNOUT_WORDS.test(line) || EXPLAIN_WORDS.test(line)) continue;
    const m = /(开票率|開票率|投票率|已开票|已開票|开票进度|開票進度|计票|計票|turnout)/i.exec(line);
    if (!m) continue;
    const end = m.index + m[0].length;
    const pct = pctOf(line.slice(end, end + 45)) || pctOf(line.slice(Math.max(0, m.index - 45), m.index));
    if (pct) { facts.turnout = pct; facts.turnoutLine = line.slice(0, 180); break; }
  }

  /* 候选人：优先从 HTML 表格行提取 */
  const rows = rawHtml.match(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi) || [];
  for (const row of rows) {
    const cells = (row.match(/<t[dh]\b[^>]*>[\s\S]*?<\/t[dh]>/gi) || [])
      .map(c => tidy(htmlToText(c))).filter(Boolean);
    if (cells.length < 2) continue;
    const pctCell = cells.find(c => pctOf(c));
    if (!pctCell || TURNOUT_WORDS.test(pctCell)) continue;
    const nameCell = cells.find(c => c !== pctCell
      && /^[\u4e00-\u9fffA-Za-z·・.\-\s]{2,24}$/.test(c)
      && !/^(候选人|候選人|政党|政黨|得票率|票数|票數|姓名|名次|name|party|votes|percent)$/i.test(c));
    if (!nameCell) continue;
    const bracket = /[（(]([^（）()]{2,16})[）)]/.exec(nameCell);
    const partyCell = cells.find(c => c !== pctCell && c !== nameCell && PARTY_WORDS.test(c))
      || (bracket ? bracket[1] : '');
    const votesCell = cells.find(c => c !== pctCell && c !== nameCell && c !== partyCell
      && !pctOf(c) && /\d{2,}/.test(c)) || '';
    const item = {
      name: nameCell.replace(/[（(][^）)]*[）)]/g, '').trim(),
      party: tidy(partyCell),
      pct: pctOf(pctCell),
      votes: numOf(votesCell)
    };
    if (!item.name || !item.pct) continue;
    const k = item.name + '|' + item.pct;
    if (seen.has(k)) continue;
    seen.add(k);
    facts.candidates.push(item);
  }

  /* 表格不可用时，从正文行回退提取 */
  if (!facts.candidates.length) {
    for (const line of lines) {
      if (line.length > 180 || TURNOUT_WORDS.test(line) || EXPLAIN_WORDS.test(line)) continue;
      const pct = pctOf(line);
      if (!pct) continue;
      const nm = line.match(/^([\u4e00-\u9fffA-Za-z·・]{2,20})/);
      if (!nm) continue;
      const pw = PARTY_WORDS.exec(line);
      const br = /[（(]([^（）()]{2,16})[）)]/.exec(line);
      facts.candidates.push({
        name: nm[1],
        party: tidy(pw ? pw[1] : (br ? br[1] : '')),
        pct,
        votes: numOf(line.replace(nm[1], '').replace(pct, ''))
      });
      if (facts.candidates.length >= 30) break;
    }
  }

  /* 其余关键行：含百分比、票数、政党或开票信息 */
  for (const line of lines) {
    if (line.length < 3 || line.length > 200) continue;
    const useful = pctOf(line) || /\d[\d,]{2,}\s*(票|votes)?/i.test(line)
      || PARTY_WORDS.test(line) || TURNOUT_WORDS.test(line);
    if (!useful) continue;
    if (/^(首页|首頁|Home|Login|登录|登入|導覽|导航|版权|版權|Copyright|©)/i.test(line)) continue;
    if (EXPLAIN_WORDS.test(line)) continue;
    if (facts.highlights.indexOf(line) < 0) facts.highlights.push(line);
    if (facts.highlights.length >= 40) break;
  }

  /* 更新时间 */
  for (const line of lines) {
    if (!UPDATE_WORDS.test(line)) continue;
    if (/\d{1,4}[-\/.\年]\d{1,2}[-\/.\月]\d{1,2}|\d{1,2}:\d{2}/.test(line)) {
      facts.updated = line.slice(0, 120); break;
    }
  }

  const parts = [];
  if (facts.turnout) parts.push('开票率 ' + facts.turnout);
  if (facts.candidates.length) {
    parts.push('候选人得票率：');
    facts.candidates.forEach(c => parts.push(
      [c.name, c.party ? '（' + c.party + '）' : '', c.pct, c.votes ? c.votes + ' 票' : ''].filter(Boolean).join(' ')
    ));
  }
  if (facts.updated) parts.push('更新：' + facts.updated);
  if (!facts.candidates.length && facts.highlights.length) parts.push(facts.highlights.join('\n'));
  facts.brief = parts.join('\n') || '未识别到开票率或候选人得票信息，已过滤网页导航与说明文字';
  return facts;
}

function grabOnce(rawUrl, depth) {
  return new Promise((resolve, reject) => {
    let u;
    try { u = new URL(rawUrl); } catch (e) { return reject(new Error('网址格式不正确')); }
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return reject(new Error('只支持 http / https 网址'));
    const mod = u.protocol === 'https:' ? https : http;
    const req = mod.get(u, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ElectionBoard/1.0)', 'Accept': 'text/html,application/xhtml+xml,*/*' },
      timeout: 20000
    }, res => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        if ((depth || 0) >= 4) return reject(new Error('重定向次数过多'));
        let next; try { next = new URL(res.headers.location, u); } catch (e) { return reject(new Error('重定向地址无效')); }
        return grabOnce(next.href, (depth || 0) + 1).then(resolve, reject);
      }
      if (res.statusCode !== 200) { res.resume(); return reject(new Error('HTTP ' + res.statusCode)); }
      const chunks = []; let size = 0; let done = false;
      res.on('data', c => {
        if (done) return;
        size += c.length;
        if (size > FETCH_LIMIT) { done = true; res.destroy(); return reject(new Error('页面内容过大')); }
        chunks.push(c);
      });
      res.on('end', () => {
        if (done) return;
        done = true;
        try {
          const buf = Buffer.concat(chunks);
          let text = buf.toString('utf8');
          const m = /charset\s*=\s*["']?\s*(gb2312|gbk|gb18030|big5)/i.exec(text.slice(0, 4096));
          if (m) { try { text = new TextDecoder(m[1].toLowerCase() === 'big5' ? 'big5' : 'gb18030').decode(buf); } catch (e) {} }
          resolve({ html: text, text: htmlToText(text) });
        } catch (e) { reject(e); }
      });
      res.on('error', reject);
    });
    req.on('timeout', () => req.destroy(new Error('抓取超时')));
    req.on('error', reject);
  });
}
async function fetchPage(rawUrl, force) {
  const key = String(rawUrl || '').trim();
  if (!key) throw new Error('缺少网址');
  const hit = FETCH_CACHE.get(key);
  if (!force && hit && Date.now() - hit.at < FETCH_TTL) return hit;
  let out;
  try {
    const g = await grabOnce(key, 0);
    out = { at: Date.now(), ok: true, text: g.text, facts: extractElectionFacts(g.html, g.text) };
  }
  catch (e) { out = { at: Date.now(), ok: false, error: e.message || String(e) }; }
  FETCH_CACHE.set(key, out);
  return out;
}
/* 定时刷新所有频道的抓取网址，让缓存不过期 */
async function refreshElectionCache() {
  if (fetchBusy) return;
  const arr = state.data['shizheng.elections.v1'];
  if (!Array.isArray(arr)) return;
  const urls = [...new Set(arr.map(c => c && c.source === 'fetch' && c.url).filter(Boolean))];
  if (!urls.length) return;
  fetchBusy = true;
  try {
    const results = await Promise.all(urls.map(async u => {
      try { return [u, await fetchPage(u, true)]; }
      catch (e) { return [u, { ok: false, error: e.message || String(e), at: Date.now() }]; }
    }));
    const map = new Map(results);
    let changed = false;
    arr.forEach(c => {
      if (!c || c.source !== 'fetch' || !c.url) return;
      const r = map.get(c.url);
      if (!r) return;
      c.fetchedAt = r.at || Date.now();
      if (r.ok) {
        const brief = r.facts ? r.facts.brief : (r.text || '');
        if (JSON.stringify(c.facts || null) === JSON.stringify(r.facts || null)
          && c.fetchedText === brief && !c.fetchError) return;
        c.facts = r.facts || null;
        c.fetchedText = brief;
        c.fetchError = '';
      } else {
        const err = r.error || '抓取失败';
        if (c.fetchError === err) return;
        c.fetchError = err;
      }
      c.updatedAt = Date.now();
      changed = true;
    });
    if (changed) { state.rev++; persist(); }
  } catch (e) {
    /* 抓取失败不影响服务运行 */
  } finally {
    fetchBusy = false;
  }
}
setInterval(() => { refreshElectionCache().catch(() => {}); }, FETCH_TTL);

/* ===== 客户端 IP / 地区识别与 3 分钟异常滑动窗口 ===== */
const REGION_POOL = ['中国大陆', '中国香港', '中国台湾', '中国澳门', '日本', '韩国', '美国', '德国', '法国', '英国', '新加坡', '澳大利亚', '加拿大', '其他'];
const IP_WINDOW = 3 * 60 * 1000;
const IP_LOG = new Map();      // key -> [{ t, region, ip }]

function clientIp(req) {
  const fwd = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  if (fwd) return fwd;
  let ip = String(req.socket && req.socket.remoteAddress || '');
  if (ip.indexOf('::ffff:') === 0) ip = ip.slice(7);
  return ip || '0.0.0.0';
}
function regionOf(ip) {
  if (!ip || ip === '0.0.0.0') return '未知';
  if (ip === '127.0.0.1' || ip === '::1') return '本机';
  if (/^(10|192\.168)\./.test(ip) || /^172\.(1[6-9]|2\d|3[01])\./.test(ip)) return '局域网';
  if (/^169\.254\./.test(ip)) return '本地链路';
  const parts = ip.split('.');
  const a = Number(parts[0]) || 0, b = Number(parts[1]) || 0;
  /* 公网 IP 只能做粗略归属；其余按前缀映射到地区池，用于异常变动检测 */
  if (/^(1|14|27|36|39|42|43|47|49|58|59|60|61|71|72|73|74|75|76|77|78|79|80|81|82|83|84|85|86|87|88|89|90|91|92|93|94|95|110|111|112|113|114|115|116|117|118|119|120|121|122|123|124|125|126|203)\./.test(ip)) return '中国大陆';
  return REGION_POOL[(a * 31 + b * 17) % REGION_POOL.length];
}
function trackRegion(key, ip, region) {
  const k = String(key || ip);
  const now = Date.now();
  const arr = (IP_LOG.get(k) || []).filter(x => now - x.t < IP_WINDOW);
  if (!arr.some(x => x.region === region)) arr.push({ t: now, region, ip });
  IP_LOG.set(k, arr.slice(-60));
  return new Set(arr.map(x => x.region)).size;
}
function captchaChanged(key) {
  const arr = IP_LOG.get(String(key || '')) || [];
  return new Set(arr.map(x => x.region)).size > 10;
}

/* ===== 图形人机验证：算术题 SVG，答案只在服务端保存 5 分钟 ===== */
const CAPTCHAS = new Map();
function newCaptcha() {
  const a = 1 + Math.floor(Math.random() * 9), b = 1 + Math.floor(Math.random() * 9);
  const id = Math.random().toString(36).slice(2, 10);
  CAPTCHAS.set(id, { answer: String(a + b), at: Date.now() });
  const noise = Array.from({ length: 6 }, (_, i) =>
    '<line x1="' + (i * 23) + '" y1="0" x2="' + ((i * 31 + 17) % 120) + '" y2="40" stroke="#9bb4d4" stroke-width="1"/>').join('');
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="132" height="42" viewBox="0 0 132 42">' +
    '<rect width="132" height="42" rx="6" fill="#e8eef7"/>' + noise +
    '<text x="12" y="30" font-family="sans-serif" font-size="20" font-weight="bold" fill="#1e3a5f">' + a + ' + ' + b + ' = ?</text></svg>';
  return { id, svg: 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64') };
}
function checkCaptcha(id, answer) {
  const key = String(id || '');
  const c = CAPTCHAS.get(key);
  CAPTCHAS.delete(key);
  return !!c && Date.now() - c.at < 5 * 60 * 1000 && String(answer || '').trim() === c.answer;
}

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

    /* 选举频道：服务端代理抓取网页正文，规避浏览器跨域 */
    if (p === '/api/fetch' && req.method === 'GET') {
      const target = url.searchParams.get('url') || '';
      const force = url.searchParams.get('force') === '1';
      try {
        const r = await fetchPage(target, force);
        return json(res, 200, {
          ok: r.ok, url: target, at: r.at,
          text: r.ok ? r.text : undefined,
          facts: r.ok ? r.facts : undefined,
          brief: r.ok && r.facts ? r.facts.brief : undefined,
          error: r.ok ? undefined : r.error
        });
      } catch (e) { return json(res, 200, { ok: false, url: target, error: e.message }); }
    }

    /* 客户端 IP / 属地：注册、发帖、评论时写入 */
    if (p === '/api/whoami' && req.method === 'GET') {
      const ip = clientIp(req);
      const region = regionOf(ip);
      const key = url.searchParams.get('key') || ip;
      const count = trackRegion(key, ip, region);
      return json(res, 200, { ok: true, ip, region, regions: count, captcha: captchaChanged(key) });
    }
    if (p === '/api/captcha' && req.method === 'GET') {
      return json(res, 200, Object.assign({ ok: true }, newCaptcha()));
    }
    if (p === '/api/captcha/check' && req.method === 'POST') {
      let body = {};
      try { body = JSON.parse((await readBody(req, 4096)).toString('utf8')); } catch (e) {}
      return json(res, 200, { ok: checkCaptcha(body.id, body.answer) });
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
