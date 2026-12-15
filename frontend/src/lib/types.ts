import type { Envelope, Mode } from "./envelope";

export interface ShorAttempt {
  a: number;
  r: number | null;
  qubits: number;
  shots: number;
  measurement: string | null;
  counts: { bits: string; count: number }[];
  outcome: string;
}

export interface AttackResult {
  mode: Mode;
  steps: { label: string; detail: string; status: "done" | "broken" | "held" }[];
  shor: { success: boolean; n: number; p: number | null; q: number | null; attempts: ShorAttempt[]; seconds: number } | null;
  recovered: Record<string, string | number> | null;
  circuit: { n: number; a: number } | null;
  classical_check: { p: number; q: number; microseconds: number } | null;
  note: string | null;
  verdict: string;
  verdict_color: "red" | "orange" | "green";
  explanation: string;
  seconds: number;
}

export interface Receipt {
  status: string;
  order_id: string;
  mode: Mode;
  amount: number;
  method: string;
  wire: Envelope;
  wire_bytes: number;
  decrypt_ms: number;
  timestamp: string;
  session_tx_id?: string;
}

export interface VaultRecord {
  id: string;
  timestamp: string;
  mode: string;
  status: "PROTECTED" | "EXPOSED";
  delivered: boolean;
  tx_hash: string;
  wire_bytes: number;
  wire: Envelope;
}

export const MODE_INFO: Record<Mode, { label: string; color: string; desc: string }> = {
  classical: { label: "Toy RSA", color: "#ef4444", desc: "Tiny RSA key that Shor's can break (stands in for today's RSA)" },
  hybrid: { label: "Hybrid", color: "#f97316", desc: "Toy RSA and ML-KEM-768 together: both secrets are needed" },
  quantum_safe: { label: "ML-KEM-768", color: "#22c55e", desc: "NIST FIPS 203 post-quantum key encapsulation" },
};
