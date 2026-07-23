/**
 * lib/api.ts
 * ──────────────────────────────────────────────────────────────────────────
 * Central API layer — ALL Flask calls go through here.
 * Next.js proxies /api/* → http://localhost:5000/api/* via next.config.ts
 * so components never hardcode localhost URLs.
 * ──────────────────────────────────────────────────────────────────────────
 */

const BASE = "/api";

// ─── Types ────────────────────────────────────────────────────────────────

export interface Transaction {
  transaction_id: string;
  sender_name: string;
  sender_account: string;
  receiver_name: string;
  receiver_account: string;
  amount: number;
  timestamp: string;
  transaction_type: "UPI" | "NEFT" | "IMPS";
  status: string;
  bank: string;
  mode?: "classical" | "quantum_safe";
}

export interface AttackStep {
  step: number;
  label: string;
  detail: string;
  status: "processing" | "cracked" | "failed" | "safe";
}

export interface AttackResult {
  algorithm: string;
  target: string;
  steps: AttackStep[];
  verdict: string;
  verdict_color: "red" | "green";
  explanation: string;
  simulation_time_ms?: number;
  factors_found?: number[];
  demonstration_n?: number;
}

export interface ScanResult {
  algorithm: string;
  risk_level: "HIGH" | "MEDIUM" | "LOW" | "UNKNOWN";
  risk_color: "red" | "orange" | "green" | "grey";
  reason: string;
  recommended_replacement: string;
  action_required: boolean;
}

export interface MigrationStep {
  step: number;
  title: string;
  description: string;
  status: "completed";
}

export interface MigrationPlan {
  current_algorithm: string;
  scan_result: ScanResult;
  steps: MigrationStep[];
  generated_at: string;
}

export interface BenchmarkStats {
  mean: number;
  min: number;
  max: number;
  stdev: number;
}

export interface BenchmarkResult {
  n_transactions: number;
  rsa: {
    algorithm: string;
    quantum_resistant: boolean;
    quantum_security_bits: number;
    key_gen_time_ms: number;
    key_size_bits: number;
    encryption: BenchmarkStats;
    decryption: BenchmarkStats;
  };
  kyber: {
    algorithm: string;
    quantum_resistant: boolean;
    quantum_security_bits: number;
    nist_standard: string;
    key_gen_time_ms: number;
    public_key_size_bytes: number;
    encapsulation: BenchmarkStats;
    decapsulation: BenchmarkStats;
  };
  chart_data: Array<{
    metric: string;
    "RSA-2048": number;
    "CRYSTALS-Kyber-768": number;
  }>;
}

export interface GatewayResult {
  transaction: Transaction;
  encryption_algorithm: string;
  encrypted_packet: string;
  encryption_time_ms: number;
  payment_status: string;
  attacker: {
    intercepted: boolean;
    attack_algorithm: string;
    attack_success: boolean;
    decrypted_data: {
      sender_account: string;
      receiver_account: string;
      amount: number;
      timestamp: string;
    } | null;
    verdict: string;
    verdict_color: "red" | "green";
    message: string;
  };
}

// ─── Health ───────────────────────────────────────────────────────────────

export async function checkHealth(): Promise<{ status: string; message: string }> {
  const res = await fetch(`${BASE}/health`);
  return res.json();
}

// ─── Payment Gateway ──────────────────────────────────────────────────────

export async function gatewayPay(
  txn: Omit<Transaction, "transaction_id" | "status">,
  mode: "classical" | "quantum_safe"
): Promise<GatewayResult> {
  const res = await fetch(`${BASE}/gateway/pay`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...txn, mode }),
  });
  return res.json();
}

// ─── Direct Encrypt (used for standalone demos) ───────────────────────────

export async function encryptRSA(txn: object): Promise<{
  ciphertext: string;
  encryption_time_ms: number;
  ciphertext_size_bytes: number;
}> {
  const res = await fetch(`${BASE}/encrypt/rsa`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(txn),
  });
  return res.json();
}

export async function encryptKyber(): Promise<{
  ciphertext: string;
  shared_secret: string;
  encapsulation_time_ms: number;
  ciphertext_size_bytes: number;
}> {
  const res = await fetch(`${BASE}/encrypt/kyber`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{}",
  });
  return res.json();
}

// ─── Attack Simulator ─────────────────────────────────────────────────────

export async function attackRSA(): Promise<AttackResult> {
  return (await fetch(`${BASE}/attack/rsa`)).json();
}

export async function attackKyber(): Promise<AttackResult> {
  return (await fetch(`${BASE}/attack/kyber`)).json();
}

// ─── Benchmark ────────────────────────────────────────────────────────────

export async function runBenchmark(n = 1000): Promise<BenchmarkResult> {
  return (await fetch(`${BASE}/benchmark?n=${n}`)).json();
}

// ─── Vulnerability Scanner ────────────────────────────────────────────────

export async function scanAlgorithm(algorithm: string): Promise<ScanResult> {
  const res = await fetch(`${BASE}/scan`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ algorithm }),
  });
  return res.json();
}

// ─── Migration Wizard ─────────────────────────────────────────────────────

export async function getMigrationPlan(algorithm: string): Promise<MigrationPlan> {
  const res = await fetch(`${BASE}/migrate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ algorithm }),
  });
  return res.json();
}

// ─── PDF Report Download ──────────────────────────────────────────────────

export async function downloadReport(algorithm: string): Promise<void> {
  const res = await fetch(`${BASE}/report`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ algorithm }),
  });
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "QuantumShield_Migration_Report.pdf";
  a.click();
  URL.revokeObjectURL(url);
}
