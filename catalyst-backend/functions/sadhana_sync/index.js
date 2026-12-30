'use strict';

const crypto = require('crypto');
const catalyst = require('zcatalyst-sdk-node');

const TABLE_NAME = 'SadhanaUsers';
const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days
const SESSION_SECRET = process.env.SESSION_SECRET || 'nitya-sadhana-change-me-in-catalyst-env';

function setCorsHeaders(req, res) {
  const origin = req.headers.origin || '*';
  res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Max-Age', '86400');
}

function sendJson(req, res, statusCode, payload) {
  setCorsHeaders(req, res);
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', chunk => {
      raw += chunk;
      if (raw.length > 512 * 1024) {
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      if (!raw) { resolve({}); return; }
      try { resolve(JSON.parse(raw)); } catch { reject(new Error('Invalid JSON body')); }
    });
    req.on('error', reject);
  });
}

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  const parts = String(stored || '').split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  const actualBuf = crypto.scryptSync(String(password), salt, 64);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

function base64UrlEncode(str) {
  return Buffer.from(str, 'utf8').toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

function base64UrlDecode(str) {
  const pad = str.length % 4 ? '='.repeat(4 - (str.length % 4)) : '';
  return Buffer.from(str.replace(/-/g, '+').replace(/_/g, '/') + pad, 'base64').toString('utf8');
}

function signToken(payloadObj) {
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const now = Math.floor(Date.now() / 1000);
  const body = base64UrlEncode(JSON.stringify({ ...payloadObj, iat: now, exp: now + TOKEN_TTL_SECONDS }));
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(`${header}.${body}`)
    .digest('base64')
    .replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
  return `${header}.${body}.${sig}`;
}

function verifyToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(`${header}.${body}`)
    .digest('base64')
    .replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
  if (sig.length !== expectedSig.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))) return null;
  try {
    const data = JSON.parse(base64UrlDecode(body));
    if (!data.exp || data.exp < Math.floor(Date.now() / 1000)) return null;
    return data;
  } catch {
    return null;
  }
}

function extractBearer(req) {
  const auth = req.headers.authorization || '';
  const match = /^Bearer\s+(.+)$/i.exec(auth);
  return match ? match[1].trim() : null;
}

function escapeZcql(val) {
  return String(val || '').replace(/'/g, "''");
}

async function findUserByEmail(app, email) {
  const zcql = app.zcql();
  const safe = escapeZcql(email);
  const rows = await zcql.executeZCQLQuery(
    `SELECT ROWID, email, displayName, passwordHash, payloadJson, updatedAt FROM ${TABLE_NAME} WHERE email = '${safe}' LIMIT 1`
  );
  if (!rows || !rows.length) return null;
  return rows[0][TABLE_NAME] || rows[0];
}

function safeParseJson(str) {
  if (!str) return null;
  try { return JSON.parse(str); } catch { return null; }
}

function hashPayload(obj) {
  return crypto.createHash('sha256').update(JSON.stringify(obj || {})).digest('hex');
}

function mergeServerAndClient(serverData, clientData) {
  if (!serverData || typeof serverData !== 'object') return clientData || {};
  if (!clientData || typeof clientData !== 'object') return serverData;

  const sTs = Date.parse((serverData.user && serverData.user.updatedAt) || '') || 0;
  const cTs = Date.parse((clientData.user && clientData.user.updatedAt) || '') || 0;
  const preferClient = cTs >= sTs;

  const mergedDays = { ...(serverData.days || {}) };
  for (const [k, cv] of Object.entries(clientData.days || {})) {
    const sv = mergedDays[k];
    if (!sv) {
      mergedDays[k] = { ...cv };
    } else {
      mergedDays[k] = {
        prayers: Math.max(Number(sv.prayers) || 0, Number(cv.prayers) || 0),
        chants: Math.max(Number(sv.chants) || 0, Number(cv.chants) || 0),
        mode: (cv.ts || 0) >= (sv.ts || 0) ? (cv.mode || sv.mode) : (sv.mode || cv.mode),
        userName: cv.userName || sv.userName,
        ts: Math.max(Number(sv.ts) || 0, Number(cv.ts) || 0),
      };
    }
  }

  const histMap = new Map();
  [...(clientData.history || []), ...(serverData.history || [])].forEach(item => {
    if (!item) return;
    const sig = `${item.timestamp || item.date}|${item.mode}|${item.totalChants}`;
    if (!histMap.has(sig)) histMap.set(sig, item);
  });
  const mergedHistory = [...histMap.values()]
    .sort((a, b) => (Date.parse(b.timestamp || '') || 0) - (Date.parse(a.timestamp || '') || 0))
    .slice(0, 365);

  const mergedPrayerCounts = { ...(serverData.prayerCounts || {}) };
  for (const [k, cv] of Object.entries(clientData.prayerCounts || {})) {
    const sv = mergedPrayerCounts[k];
    if (!sv) {
      mergedPrayerCounts[k] = { ...cv };
    } else {
      mergedPrayerCounts[k] = {
        title: cv.title || sv.title,
        completed: Math.max(Number(sv.completed) || 0, Number(cv.completed) || 0),
        chants: Math.max(Number(sv.chants) || 0, Number(cv.chants) || 0),
      };
    }
  }

  const cmMap = new Map();
  (preferClient
    ? [...(serverData.customMantras || []), ...(clientData.customMantras || [])]
    : [...(clientData.customMantras || []), ...(serverData.customMantras || [])]
  ).forEach(m => { if (m && m.key) cmMap.set(m.key, m); });

  const chMap = new Map();
  const allChallenges = preferClient
    ? [...(serverData.challenges || []), ...(clientData.challenges || [])]
    : [...(clientData.challenges || []), ...(serverData.challenges || [])];
  allChallenges.forEach(ch => {
    if (!ch || !ch.id) return;
    const prev = chMap.get(ch.id);
    if (!prev) {
      chMap.set(ch.id, { ...ch, completedDates: [...(ch.completedDates || [])] });
    } else {
      const dates = [...new Set([...(prev.completedDates || []), ...(ch.completedDates || [])])].sort();
      const done = dates.length >= (ch.durationDays || prev.durationDays || 21);
      chMap.set(ch.id, {
        ...prev,
        ...ch,
        completedDates: dates,
        status: (done || prev.status === 'completed' || ch.status === 'completed') ? 'completed' : 'active',
      });
    }
  });

  const primary = preferClient ? clientData : serverData;
  const secondary = preferClient ? serverData : clientData;
  return {
    ...secondary,
    ...primary,
    schemaVersion: 4,
    user: {
      ...(secondary.user || {}),
      ...(primary.user || {}),
      name: (primary.user && primary.user.name) || (secondary.user && secondary.user.name) || 'Sadhak',
      updatedAt: new Date(Math.max(sTs, cTs, Date.now())).toISOString(),
    },
    customMantras: [...cmMap.values()],
    challenges: [...chMap.values()],
    totalPrayers: Math.max(Number(serverData.totalPrayers) || 0, Number(clientData.totalPrayers) || 0, mergedHistory.length),
    totalChants: Math.max(Number(serverData.totalChants) || 0, Number(clientData.totalChants) || 0),
    prayerCounts: mergedPrayerCounts,
    days: mergedDays,
    history: mergedHistory,
  };
}

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') {
    setCorsHeaders(req, res);
    res.writeHead(204);
    res.end();
    return;
  }

  const urlObj = new URL(req.url, 'https://catalyst.local');
  // Normalize path across all Catalyst Advanced I/O routing variants
  const path = urlObj.pathname
    .replace(/^\/server\/[^/]+/, '')
    .replace(/^\/sadhana_sync(?=\/|$)/, '')
    .replace(/\/+$/, '') || '/';

  try {
    if (req.method === 'GET' && (path === '/' || path === '/health')) {
      return sendJson(req, res, 200, { ok: true, service: 'nitya-sadhana-sync', table: TABLE_NAME });
    }

    const app = catalyst.initialize(req);
    const table = app.datastore().table(TABLE_NAME);

    // POST /auth/register
    if (req.method === 'POST' && path === '/auth/register') {
      const body = await readJsonBody(req);
      const email = normalizeEmail(body.email);
      const password = String(body.password || '');
      const displayName = String(body.name || 'Sadhak').trim().slice(0, 60) || 'Sadhak';

      if (!isValidEmail(email)) return sendJson(req, res, 400, { error: 'Please enter a valid email address.' });
      if (password.length < 6) return sendJson(req, res, 400, { error: 'Password must be at least 6 characters.' });

      const existing = await findUserByEmail(app, email);
      if (existing) {
        return sendJson(req, res, 409, { error: 'An account with this email already exists. Please sign in.' });
      }

      const nowIso = new Date().toISOString();
      const payloadStr = body.localData ? JSON.stringify(body.localData) : '{}';
      const inserted = await table.insertRow({
        email,
        displayName,
        passwordHash: hashPassword(password),
        payloadJson: payloadStr,
        updatedAt: nowIso,
      });

      const token = signToken({ rowId: String(inserted.ROWID), email, displayName });
      return sendJson(req, res, 201, {
        ok: true,
        token,
        user: { email, displayName },
        data: body.localData || null,
        updatedAt: nowIso,
      });
    }

    // POST /auth/login
    if (req.method === 'POST' && path === '/auth/login') {
      const body = await readJsonBody(req);
      const email = normalizeEmail(body.email);
      const password = String(body.password || '');

      if (!isValidEmail(email) || !password) {
        return sendJson(req, res, 400, { error: 'Email and password are required.' });
      }

      const row = await findUserByEmail(app, email);
      if (!row || !verifyPassword(password, row.passwordHash)) {
        return sendJson(req, res, 401, { error: 'Invalid email or password.' });
      }

      const token = signToken({ rowId: String(row.ROWID), email: row.email, displayName: row.displayName });
      return sendJson(req, res, 200, {
        ok: true,
        token,
        user: { email: row.email, displayName: row.displayName },
        data: safeParseJson(row.payloadJson),
        updatedAt: row.updatedAt || null,
      });
    }

    // Protected Sync Routes
    const claims = verifyToken(extractBearer(req));
    if (!claims) {
      return sendJson(req, res, 401, { error: 'Session expired. Please sign in again.' });
    }

    // GET /sync/pull
    if (req.method === 'GET' && path === '/sync/pull') {
      const row = await findUserByEmail(app, claims.email);
      if (!row) return sendJson(req, res, 404, { error: 'Account not found.' });
      return sendJson(req, res, 200, {
        ok: true,
        user: { email: row.email, displayName: row.displayName },
        data: safeParseJson(row.payloadJson),
        updatedAt: row.updatedAt || null,
      });
    }

    // POST /sync/batch (Single atomic Pull + Merge + Conditional Write — minimizes Catalyst free-tier DB writes)
    if (req.method === 'POST' && path === '/sync/batch') {
      const body = await readJsonBody(req);
      const row = await findUserByEmail(app, claims.email);
      if (!row) return sendJson(req, res, 404, { error: 'Account not found.' });

      const serverData = safeParseJson(row.payloadJson);
      const clientData = (body && body.data && typeof body.data === 'object') ? body.data : null;
      const merged = clientData ? mergeServerAndClient(serverData, clientData) : (serverData || {});

      const beforeHash = hashPayload(serverData);
      const afterHash = hashPayload(merged);
      const changed = !serverData || beforeHash !== afterHash;
      let updatedAt = row.updatedAt || new Date().toISOString();

      if (changed) {
        updatedAt = new Date().toISOString();
        const displayName = String((merged.user && merged.user.name) || row.displayName || 'Sadhak').slice(0, 60);
        await table.updateRow({
          ROWID: row.ROWID,
          displayName,
          payloadJson: JSON.stringify(merged),
          updatedAt,
        });
      }

      return sendJson(req, res, 200, {
        ok: true,
        updated: changed,
        user: { email: row.email, displayName: row.displayName },
        data: merged,
        updatedAt,
      });
    }

    // POST /sync/push
    if (req.method === 'POST' && path === '/sync/push') {
      const body = await readJsonBody(req);
      if (!body.data || typeof body.data !== 'object') {
        return sendJson(req, res, 400, { error: 'Missing sync data.' });
      }
      const row = await findUserByEmail(app, claims.email);
      if (!row) return sendJson(req, res, 404, { error: 'Account not found.' });

      const nowIso = new Date().toISOString();
      const displayName = String((body.data.user && body.data.user.name) || row.displayName || 'Sadhak').slice(0, 60);
      await table.updateRow({
        ROWID: row.ROWID,
        displayName,
        payloadJson: JSON.stringify(body.data),
        updatedAt: nowIso,
      });

      return sendJson(req, res, 200, { ok: true, updatedAt: nowIso });
    }

    return sendJson(req, res, 404, { error: 'Endpoint not found.' });
  } catch (err) {
    return sendJson(req, res, 500, { error: err && err.message ? err.message : 'Server error' });
  }
};
