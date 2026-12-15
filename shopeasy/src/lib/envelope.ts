/**
 * The QuantumShield payment envelope (same format as backend/channel_crypto.py).
 *
 *   classical     tiny RSA wraps a secret              -> breakable by Shor's
 *   hybrid        tiny RSA secret + ML-KEM-768 secret
 *   quantum_safe  ML-KEM-768 secret
 *
 * The payload is AES-256-GCM under HKDF-SHA256(secret(s)). The noble libraries are
 * used instead of WebCrypto because a phone opens the demo over plain http, where
 * crypto.subtle is not available.
 *
 * The same file exists in frontend/src/lib and shopeasy/src/lib.
 */
import { gcm } from "@noble/ciphers/aes.js";
import { hkdf } from "@noble/hashes/hkdf.js";
import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex, concatBytes, hexToBytes, randomBytes, utf8ToBytes } from "@noble/hashes/utils.js";
import { ml_kem768 } from "@noble/post-quantum/ml-kem.js";

export type Mode = "classical" | "hybrid" | "quantum_safe";

export interface PublicKey {
  mode: Mode;
  rsa?: { kid: string; n: number; e: number };
  kem?: { algorithm: string; public_key: string };
}

export interface Envelope {
  v: 1;
  mode: Mode;
  rsa?: { kid: string; n: number; e: number; wrapped: number[] };
  kem?: { ct: string };
  nonce: string;
  ciphertext: string;
}

export interface ToyPrivateKey {
  n: number;
  d: number;
}

const label = (mode: Mode) => utf8ToBytes(`quantumshield-v1:${mode}`);
const payloadKey = (mode: Mode, parts: Uint8Array[]) =>
  hkdf(sha256, concatBytes(...parts), undefined, label(mode), 32);

function modPow(base: number, exp: number, mod: number): number {
  let result = 1;
  base %= mod;
  while (exp > 0) {
    if (exp & 1) result = (result * base) % mod;
    base = (base * base) % mod;
    exp >>= 1;
  }
  return result;
}

/** Encrypt a payment to the receiver's public key. */
export function seal(payment: unknown, key: PublicKey): Envelope {
  const { mode } = key;
  const parts: Uint8Array[] = [];
  const env = { v: 1, mode } as Envelope;
  if (mode !== "quantum_safe") {
    const { kid, n, e } = key.rsa!;
    const secret = randomBytes(32);
    const pieces = Array.from(secret).flatMap((b) => [b >> 4, b & 15]);
    env.rsa = { kid, n, e, wrapped: pieces.map((m) => modPow(m, e, n)) };
    parts.push(secret);
  }
  if (mode !== "classical") {
    const { cipherText, sharedSecret } = ml_kem768.encapsulate(hexToBytes(key.kem!.public_key));
    env.kem = { ct: bytesToHex(cipherText) };
    parts.push(sharedSecret);
  }
  const nonce = randomBytes(12);
  const body = gcm(payloadKey(mode, parts), nonce, label(mode)).encrypt(utf8ToBytes(JSON.stringify(payment)));
  env.nonce = bytesToHex(nonce);
  env.ciphertext = bytesToHex(body);
  return env;
}

/** Open a classical envelope with the toy private key (the merchant's side). Throws if altered. */
export function openClassical(env: Envelope, key: ToyPrivateKey): unknown {
  if (env.mode !== "classical" || env.rsa?.wrapped.length !== 64) throw new Error("not a classical envelope");
  const pieces = env.rsa.wrapped.map((c) => modPow(c, key.d, key.n));
  if (pieces.some((m) => !(m >= 0 && m <= 15))) throw new Error("wrong key");
  const secret = Uint8Array.from({ length: 32 }, (_, i) => (pieces[2 * i] << 4) | pieces[2 * i + 1]);
  const plain = gcm(payloadKey(env.mode, [secret]), hexToBytes(env.nonce), label(env.mode)).decrypt(
    hexToBytes(env.ciphertext),
  );
  return JSON.parse(new TextDecoder().decode(plain));
}
