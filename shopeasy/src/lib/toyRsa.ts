/** A fresh tiny RSA key for each checkout. Server side only: d never leaves the merchant. */
import { randomBytes, randomInt } from "crypto";

// Each of these has been factored by backend/shor.py on the simulator.
const MODULI: [number, number][] = [[11, 13], [11, 17], [11, 19], [13, 17], [13, 19]];

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

function modPow(base: number, exp: number, mod: number): number {
  let result = 1;
  for (base %= mod; exp > 0; exp >>= 1) {
    if (exp & 1) result = (result * base) % mod;
    base = (base * base) % mod;
  }
  return result;
}

function inverse(a: number, m: number): number {
  for (let x = 1; x < m; x++) if ((a * x) % m === 1) return x;
  throw new Error("no inverse");
}

export function generateToyKey() {
  const [p, q] = MODULI[randomInt(MODULI.length)];
  const n = p * q;
  const phi = (p - 1) * (q - 1);
  for (;;) {
    const e = randomInt(3, phi);
    const changed = Array.from({ length: 16 }, (_, m) => m).filter((m) => modPow(m, e, n) !== m).length;
    if (gcd(e, phi) === 1 && changed >= 10) {
      return { kid: randomBytes(8).toString("hex"), n, e, d: inverse(e, phi) };
    }
  }
}
