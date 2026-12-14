"""Feasibility check: real Shor order-finding on Qiskit Aer. Factors come only from measurements."""
import math, random, sys, time
from fractions import Fraction
import numpy as np
from qiskit import QuantumCircuit, transpile
from qiskit.circuit.library import QFTGate, UnitaryGate
from qiskit_aer import AerSimulator

sim = AerSimulator()

def mult_gate(m, N, n):
    """Controlled |y> -> |m*y mod N> as a permutation matrix (control is the lowest qubit)."""
    dim = 2 ** (n + 1)
    U = np.zeros((dim, dim))
    for i in range(dim):
        c, y = i & 1, i >> 1
        ny = (m * y) % N if c and y < N else y
        U[(ny << 1) | c, i] = 1
    return UnitaryGate(U)

def order_find(a, N, shots=64):
    """One recycled counting qubit (semi-classical inverse QFT): n+1 qubits total."""
    n = N.bit_length()
    t = 2 * n
    qc = QuantumCircuit(1 + n, t)
    qc.x(1)
    for i in range(t):
        qc.reset(0)
        qc.h(0)
        qc.append(mult_gate(pow(a, 2 ** (t - 1 - i), N), N, n), list(range(n + 1)))
        for j in range(i):
            with qc.if_test((qc.clbits[j], 1)):
                qc.p(-math.pi / 2 ** (i - j), 0)
        qc.h(0)
        qc.measure(0, i)
    counts = sim.run(transpile(qc, sim, optimization_level=0), shots=shots).result().get_counts()
    for bits, _ in sorted(counts.items(), key=lambda kv: -kv[1]):
        r = Fraction(int(bits, 2), 2 ** t).limit_denominator(N - 1).denominator
        for mult in range(1, 5):
            if pow(a, r * mult, N) == 1:
                return r * mult, qc.num_qubits
    return None, qc.num_qubits

def shor(N, seed=7):
    rng = random.Random(seed)
    for attempt in range(1, 13):
        a = rng.randrange(2, N - 1)
        if math.gcd(a, N) != 1:
            continue  # skip lucky guesses so the quantum part does the work
        r, q = order_find(a, N)
        if r and r % 2 == 0 and pow(a, r // 2, N) != N - 1:
            p = math.gcd(pow(a, r // 2, N) - 1, N)
            if 1 < p < N:
                return p, N // p, a, r, q, attempt
    return None

for N in map(int, sys.argv[1:]):
    t0 = time.time()
    res = shor(N)
    dt = time.time() - t0
    if res:
        p, q, a, r, qubits, tries = res
        print(f"N={N:4d} -> {p} x {q} | a={a} r={r} | {qubits} qubits | attempts={tries} | {dt:.1f}s", flush=True)
    else:
        print(f"N={N} failed after {dt:.1f}s", flush=True)
