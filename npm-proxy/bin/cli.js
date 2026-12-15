#!/usr/bin/env node
/**
 * QuantumShield proxy for Node. Same routes and wire format as backend/proxy_server.py.
 *
 *   RSA_ONLY:  forwards the browser's envelope; the merchant holds the RSA key.
 *   KYBER_PQC: opens the ML-KEM-768 envelope and forwards the payment.
 */
const crypto = require('node:crypto');
const express = require('express');
const cors = require('cors');
const readlineSync = require('readline-sync');

const args = process.argv.slice(2);
function getArg(flag, fallback) {
  const i = args.findIndex((a) => a === flag || a === `-${flag[2]}`);
  return i !== -1 && args[i + 1] ? args[i + 1] : fallback;
}

let port = parseInt(getArg('--port', '8443'), 10);
let upstream = getArg('--upstream', 'http://localhost:3001');
let initialMode = getArg('--mode', 'KYBER_PQC');

if (process.stdin.isTTY && args.length === 0) {
  console.log('\nQuantumShield proxy setup');
  upstream = readlineSync.question(`Upstream app URL [${upstream}]: `).trim() || upstream;
  port = parseInt(readlineSync.question(`Listening port [${port}]: `).trim(), 10) || port;
  const m = readlineSync.question('Mode: [1] KYBER_PQC  [2] RSA_ONLY  [1]: ').trim();
  if (m === '2') initialMode = 'RSA_ONLY';
}

if (!/^https?:\/\//.test(upstream)) upstream = `http://${upstream}`;
const payUrl = upstream.endsWith('/api/pay') ? upstream : `${upstream.replace(/\/$/, '')}/api/pay`;
const dashboards = (process.env.DASHBOARD_ORIGINS || 'http://localhost:3000,http://127.0.0.1:3000').split(',');
const MODES = ['RSA_ONLY', 'KYBER_PQC'];

async function main() {
  const { ml_kem768 } = await import('@noble/post-quantum/ml-kem.js');
  const keys = ml_kem768.keygen();
  const state = { mode: MODES.includes(initialMode) ? initialMode : 'KYBER_PQC', since: new Date().toISOString() };
  const vault = [];
  let counter = 1000;

  const open = (env) => {
    const label = Buffer.from(`quantumshield-v1:${env.mode}`);
    const secret = ml_kem768.decapsulate(Buffer.from(env.kem.ct, 'hex'), keys.secretKey);
    const key = Buffer.from(crypto.hkdfSync('sha256', secret, Buffer.alloc(0), label, 32));
    const body = Buffer.from(env.ciphertext, 'hex');
    const aes = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(env.nonce, 'hex'), { authTagLength: 16 });
    aes.setAAD(label);
    aes.setAuthTag(body.subarray(body.length - 16));
    return JSON.parse(Buffer.concat([aes.update(body.subarray(0, body.length - 16)), aes.final()]).toString());
  };

  const app = express();
  app.use(express.json({ limit: '64kb' }));
  const anyOrigin = cors();
  const dashboardOnly = cors({ origin: dashboards });
  const localOnly = (req, res, next) => {
    const local = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);
    const origin = req.headers.origin;
    if (!local || (origin && !dashboards.includes(origin))) {
      return res.status(403).json({ error: 'control routes answer only to the dashboard on this machine' });
    }
    next();
  };

  app.options(['/proxy/pay', '/api/proxy/pubkey', '/api/proxy/status'], anyOrigin);
  app.options(['/api/proxy/activate', '/api/proxy/vault', '/api/proxy/vault/clear'], dashboardOnly);

  app.get('/api/proxy/status', anyOrigin, (req, res) => res.json({
    service: 'QuantumShield proxy', port, mode: state.mode, pqc_active: state.mode === 'KYBER_PQC',
    harvested_count: vault.length, active_since: state.since, upstream,
  }));

  app.get('/api/proxy/pubkey', anyOrigin, (req, res) => res.json({
    mode: 'quantum_safe',
    kem: { algorithm: 'ML-KEM-768', public_key: Buffer.from(keys.publicKey).toString('hex') },
  }));

  app.post('/proxy/pay', anyOrigin, async (req, res) => {
    const envelope = req.body?.envelope;
    const protectedMode = state.mode === 'KYBER_PQC';
    if (!envelope || typeof envelope.ciphertext !== 'string' || typeof envelope.nonce !== 'string') {
      return res.status(400).json({ error: 'request is not a QuantumShield envelope' });
    }
    if (envelope.mode !== (protectedMode ? 'quantum_safe' : 'classical')) {
      return res.status(409).json({ error: 'the protection mode changed; try the payment again' });
    }
    const wire = JSON.stringify(envelope);
    const record = {
      id: `TX-${++counter}`, timestamp: new Date().toLocaleString(),
      mode: protectedMode ? 'ML-KEM-768' : 'Toy RSA', status: protectedMode ? 'PROTECTED' : 'EXPOSED',
      delivered: false, tx_hash: `0x${crypto.createHash('sha256').update(wire).digest('hex')}`,
      wire_bytes: wire.length, wire: envelope,
    };
    vault.unshift(record);
    vault.length = Math.min(vault.length, 100);

    let message;
    try {
      message = protectedMode ? { payment: open(envelope) } : { envelope };
    } catch {
      return res.status(400).json({ error: 'decryption failed: the data was altered or the key is wrong' });
    }
    try {
      const reply = await fetch(payUrl, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(message), signal: AbortSignal.timeout(10000),
      });
      const answer = reply.ok ? await reply.json() : null;
      if (answer?.status !== 'SUCCESS' || !answer.order_id) throw new Error('not confirmed');
      record.delivered = true;
      res.json({ ...answer, mode: record.mode, pqc_secured: protectedMode, tx_hash: record.tx_hash, wire_bytes: record.wire_bytes });
    } catch {
      res.status(502).json({ error: 'the merchant did not confirm the payment' });
    }
  });

  app.post('/api/proxy/activate', dashboardOnly, localOnly, (req, res) => {
    if (!MODES.includes(req.body?.mode)) return res.status(400).json({ error: 'mode must be RSA_ONLY or KYBER_PQC' });
    state.mode = req.body.mode;
    state.since = new Date().toISOString();
    res.json({ status: 'SUCCESS', mode: state.mode, active_since: state.since });
  });
  app.get('/api/proxy/vault', dashboardOnly, localOnly, (req, res) => res.json({ total_harvested: vault.length, vault }));
  app.post('/api/proxy/vault/clear', dashboardOnly, localOnly, (req, res) => {
    vault.length = 0;
    res.json({ status: 'CLEARED' });
  });

  app.listen(port, '0.0.0.0', () => console.log(`QuantumShield proxy on port ${port}, mode ${state.mode}, forwarding to ${payUrl}`));
}

main();
