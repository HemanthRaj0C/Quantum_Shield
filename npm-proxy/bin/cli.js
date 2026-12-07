#!/usr/bin/env node

/**
 * ⚡ QuantumShield Node.js Reverse Proxy CLI
 * NIST FIPS 203 (ML-KEM-768 / CRYSTALS-Kyber)
 */

const express = require('express');
const cors = require('cors');
const http = require('http');
const readlineSync = require('readline-sync');
const { ml_kem768 } = require('@noble/post-quantum/ml-kem');

// Parse command-line args
const args = process.argv.slice(2);
function getArg(flag, defaultVal) {
  const idx = args.findIndex(a => a === flag || a === `-${flag[2]}`);
  if (idx !== -1 && args[idx + 1]) return args[idx + 1];
  return defaultVal;
}

let port = parseInt(getArg('--port', '8443'), 10);
let upstream = getArg('--upstream', 'http://localhost:3001');
let mode = getArg('--mode', 'KYBER_PQC');

// Interactive Wizard if run without flags in interactive terminal
if (process.stdin.isTTY && !args.some(a => a.startsWith('--') || a.startsWith('-'))) {
  console.log('\n🌐 QuantumShield PQC Node Reverse Proxy — Setup Wizard');
  console.log('──────────────────────────────────────────────────────');
  const uIn = readlineSync.question(`Enter target upstream app URL [default: ${upstream}]: `);
  if (uIn.trim()) upstream = uIn.trim();

  const pIn = readlineSync.question(`Enter proxy listening port [default: ${port}]: `);
  if (pIn.trim() && !isNaN(parseInt(pIn.trim()))) port = parseInt(pIn.trim(), 10);

  const mIn = readlineSync.question('Select initial protection mode ([1] KYBER_PQC (Post-Quantum Safe) / [2] RSA_ONLY) [default: 1]: ');
  if (mIn.trim() === '2' || mIn.trim().toLowerCase() === 'rsa') mode = 'RSA_ONLY';
  console.log('');
}

if (!upstream.startsWith('http://') && !upstream.startsWith('https://')) {
  upstream = 'http://' + upstream;
}
const upstreamPayUrl = upstream.endsWith('/api/pay') ? upstream : `${upstream.replace(/\/$/, '')}/api/pay`;

// Generate proxy's ML-KEM-768 keypair
const keypair = ml_kem768.keygen(); // { publicKey, secretKey }
const pubKeyHex = Buffer.from(keypair.publicKey).toString('hex');

// Proxy Vault & Log
const HARVEST_VAULT = [];
const PROXY_STATE = { mode: mode, active_since: new Date().toISOString() };

const app = express();
app.use(cors({ origin: '*' }));
app.use(express.json({ limit: '10mb' }));

// Helper: XOR decrypt with shared secret
function xorDecryptWithSecret(payloadHex, secretHex) {
  const data = Buffer.from(payloadHex, 'hex');
  const key = Buffer.from(secretHex, 'hex');
  const out = Buffer.alloc(data.length);
  for (let i = 0; i < data.length; i++) {
    out[i] = data[i] ^ key[i % key.length];
  }
  return out.toString('utf-8');
}

// ── Control & Status Endpoints ───────────────────────────────────────────────
app.get('/api/proxy/status', (req, res) => {
  res.json({
    status: 'ACTIVE',
    mode: PROXY_STATE.mode,
    pqc_active: PROXY_STATE.mode === 'KYBER_PQC',
    algorithm: 'ML-KEM-768',
    nist_standard: 'NIST FIPS 203',
    quantum_security_bits: 184,
    listening_port: port,
    upstream_target: upstreamPayUrl,
    vault_item_count: HARVEST_VAULT.length,
  });
});

app.post('/api/proxy/activate', (req, res) => {
  const newMode = req.body?.mode;
  if (newMode === 'KYBER_PQC' || newMode === 'RSA_ONLY') {
    PROXY_STATE.mode = newMode;
  }
  res.json({ status: 'SUCCESS', mode: PROXY_STATE.mode, pqc_active: PROXY_STATE.mode === 'KYBER_PQC' });
});

app.get('/api/proxy/pubkey', (req, res) => {
  res.json({
    public_key_hex: pubKeyHex,
    algorithm: 'ML-KEM-768',
    public_key_size_bytes: keypair.publicKey.length,
    note: 'Use this public key with ml_kem768.encapsulate(). Send kyber_ciphertext to /api/proxy/pay/kyber',
  });
});

app.get('/api/proxy/vault', (req, res) => {
  res.json({ count: HARVEST_VAULT.length, mode: PROXY_STATE.mode, vault: HARVEST_VAULT });
});

app.post('/api/proxy/vault/clear', (req, res) => {
  HARVEST_VAULT.length = 0;
  res.json({ status: 'CLEARED', message: 'Vault reset.' });
});

// ── Kyber Payment Handler ───────────────────────────────────────────────────
app.post('/api/proxy/pay/kyber', async (req, res) => {
  try {
    const { kyber_ciphertext, kyber_encrypted_payload, amount, method, payment_summary } = req.body || {};
    
    // Decapsulate using ML-KEM-768 secret key
    const ctBytes = new Uint8Array(Buffer.from(kyber_ciphertext, 'hex'));
    const sharedSecret = ml_kem768.decapsulate(ctBytes, keypair.secretKey);
    const sharedSecretHex = Buffer.from(sharedSecret).toString('hex');

    // Decrypt XOR payload
    const plaintext = xorDecryptWithSecret(kyber_encrypted_payload, sharedSecretHex);
    const paymentData = JSON.parse(plaintext);

    // Forward to upstream target
    const forwardBody = JSON.stringify(paymentData);
    const upstreamRes = await fetch(upstreamPayUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'User-Agent': 'QuantumShield-NodeProxy/1.0' },
      body: forwardBody,
    });
    const merchantData = upstreamRes.ok ? await upstreamRes.json() : { order_id: `SE-NK${Date.now()}` };

    const record = {
      id: `TX-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString(),
      status: 'PROTECTED',
      mode: 'KYBER-768 (PQC)',
      algorithm: 'ML-KEM-768 (NIST FIPS 203)',
      tx_hash: `0x${Buffer.from(kyber_ciphertext.slice(0, 32)).toString('hex')}`,
      merchant: 'ShopEasy Store',
      method: method || paymentData.method || 'card',
      amount: amount || paymentData.amount || 2999,
      kyber_ciphertext: kyber_ciphertext,
      kyber_encrypted_payload: kyber_encrypted_payload,
      raw_payload: { amount: amount || paymentData.amount, method: method || paymentData.method },
      merchant_response: merchantData,
    };
    HARVEST_VAULT.unshift(record);

    res.json({
      status: 'SUCCESS',
      order_id: merchantData.order_id || record.id,
      amount: record.raw_payload.amount,
      pqc_secured: true,
      mode: 'KYBER-768 (PQC)',
      tx_hash: record.tx_hash,
      kyber_ciphertext_preview: `${kyber_ciphertext.slice(0, 64)}...`,
    });
  } catch (err) {
    console.error('Proxy Error:', err);
    res.status(400).json({ error: `Kyber proxy failed: ${err.message}` });
  }
});

// ── RSA Payment Handler ─────────────────────────────────────────────────────
app.post('/proxy/pay', async (req, res) => {
  try {
    const data = req.body || {};
    const forwardBody = JSON.stringify(data);
    const upstreamRes = await fetch(upstreamPayUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'User-Agent': 'QuantumShield-NodeProxy/1.0' },
      body: forwardBody,
    });
    const merchantData = upstreamRes.ok ? await upstreamRes.json() : { order_id: `SE-R${Date.now()}` };

    const record = {
      id: `TX-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString(),
      status: PROXY_STATE.mode === 'KYBER_PQC' ? 'PROTECTED' : 'EXPOSED',
      mode: PROXY_STATE.mode,
      algorithm: PROXY_STATE.mode === 'KYBER_PQC' ? 'ML-KEM-768 (NIST FIPS 203)' : 'RSA-2048 (Classical)',
      tx_hash: `0x${Buffer.from(data.rsa_encrypted_key || '0000').toString('hex')}`,
      merchant: 'ShopEasy Store',
      method: data.method || 'card',
      amount: data.amount || 2999,
      raw_payload: data,
      merchant_response: merchantData,
    };
    HARVEST_VAULT.unshift(record);

    res.json({
      status: 'SUCCESS',
      order_id: merchantData.order_id || record.id,
      amount: data.amount,
      pqc_secured: PROXY_STATE.mode === 'KYBER_PQC',
      mode: PROXY_STATE.mode,
      tx_hash: record.tx_hash,
    });
  } catch (err) {
    res.status(500).json({ error: `Proxy forwarding failed: ${err.message}` });
  }
});

// Launch server
app.listen(port, '0.0.0.0', () => {
  console.log('=' .repeat(65));
  console.log('⚡ QuantumShield PQC Node Reverse Proxy');
  console.log(`   Listening on: http://0.0.0.0:${port}`);
  console.log(`   Forwarding to: ${upstreamPayUrl}`);
  console.log(`   Initial Mode: ${PROXY_STATE.mode}`);
  console.log('   Standard: NIST FIPS 203 (ML-KEM-768)');
  console.log('=' .repeat(65));
});
