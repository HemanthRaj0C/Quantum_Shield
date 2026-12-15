"""
Real Shor's algorithm on the Qiskit Aer simulator.

The factors come only from measured quantum results: no trial division, no
lucky gcd guesses, no fixed seeds and no artificial delays. One recycled
counting qubit (semi-classical inverse QFT) keeps the circuit at n+1 qubits.
The modular multiplications are built as permutation matrices, which is
practical only for small N.
"""

import io
import math
import random
import threading
import time
from fractions import Fraction

import numpy as np
from qiskit import QuantumCircuit, transpile
from qiskit.circuit import Gate
from qiskit.circuit.library import UnitaryGate
from qiskit_aer import AerSimulator

MAX_N = 255
_simulator = AerSimulator()
_draw_lock = threading.Lock()
_drawings: dict[tuple[int, int], bytes] = {}


def _multiplier(m: int, N: int, n: int) -> UnitaryGate:
    """Controlled |y> -> |m*y mod N> (the control is the lowest qubit)."""
    dim = 2 ** (n + 1)
    U = np.zeros((dim, dim))
    for i in range(dim):
        control, y = i & 1, i >> 1
        new_y = (m * y) % N if control and y < N else y
        U[(new_y << 1) | control, i] = 1
    return UnitaryGate(U, label=f"mul {m} mod {N}")


def build_circuit(a: int, N: int, for_drawing: bool = False) -> QuantumCircuit:
    """The order-finding circuit. for_drawing shows each feed-forward block as one box."""
    n = N.bit_length()
    t = 2 * n
    qc = QuantumCircuit(1 + n, t)
    qc.x(1)
    for i in range(t):
        qc.reset(0)
        qc.h(0)
        multiplier = pow(a, 2 ** (t - 1 - i), N)
        qc.append(_multiplier(multiplier, N, n), list(range(n + 1)))
        if for_drawing:
            if i:
                qc.append(Gate(f"P(c0..c{i - 1})", 1, []), [0])
        else:
            for j in range(i):
                with qc.if_test((qc.clbits[j], 1)):
                    qc.p(-math.pi / 2 ** (i - j), 0)
        qc.h(0)
        qc.measure(0, i)
    return qc


def order_find(a: int, N: int, shots: int = 64) -> dict:
    qc = build_circuit(a, N)
    t = qc.num_clbits
    counts = _simulator.run(transpile(qc, _simulator, optimization_level=0), shots=shots).result().get_counts()
    ranked = sorted(counts.items(), key=lambda kv: -kv[1])
    result = {"a": a, "r": None, "qubits": qc.num_qubits, "shots": shots, "measurement": None,
              "counts": [{"bits": b, "count": c} for b, c in ranked[:6]]}
    for bits, _ in ranked:
        r = Fraction(int(bits, 2), 2 ** t).limit_denominator(N - 1).denominator
        for k in range(1, 5):
            if pow(a, r * k, N) == 1:
                result.update(r=r * k, measurement=bits)
                return result
    return result


def factor(N: int, max_attempts: int = 12) -> dict:
    """Factor N. Every base tried is reported, including the ones that did not work."""
    if not isinstance(N, int) or not 15 <= N <= MAX_N or N % 2 == 0:
        raise ValueError(f"the simulator factors odd composites from 15 to {MAX_N}")
    rng = random.SystemRandom()
    bases = [a for a in range(2, N - 1) if math.gcd(a, N) == 1]  # no lucky guesses
    rng.shuffle(bases)
    started, attempts = time.perf_counter(), []
    for a in bases[:max_attempts]:
        found = order_find(a, N)
        attempts.append(found)
        r = found["r"]
        if r is None:
            found["outcome"] = "no usable period in the measurements"
        elif r % 2:
            found["outcome"] = f"period {r} is odd, try another base"
        elif pow(a, r // 2, N) == N - 1:
            found["outcome"] = f"a^(r/2) = -1 mod N, try another base"
        else:
            p = math.gcd(pow(a, r // 2, N) - 1, N)
            if 1 < p < N:
                found["outcome"] = f"factors {p} x {N // p}"
                return {"success": True, "n": N, "p": p, "q": N // p, "attempts": attempts,
                        "seconds": round(time.perf_counter() - started, 2)}
            found["outcome"] = "gcd gave a trivial factor, try another base"
    return {"success": False, "n": N, "p": None, "q": None, "attempts": attempts,
            "seconds": round(time.perf_counter() - started, 2)}


def circuit_png(N: int, a: int) -> bytes:
    """Draw the circuit that order_find(a, N) runs."""
    if not (15 <= N <= MAX_N and 1 < a < N and math.gcd(a, N) == 1):
        raise ValueError("a must be coprime to N, with 15 <= N <= 255")
    with _draw_lock:
        if (N, a) not in _drawings:
            import matplotlib
            matplotlib.use("Agg")
            import matplotlib.pyplot as plt

            fig = build_circuit(a, N, for_drawing=True).draw(output="mpl", style="iqp", fold=28)
            buf = io.BytesIO()
            fig.savefig(buf, format="png", bbox_inches="tight", dpi=110)
            plt.close(fig)
            if len(_drawings) > 60:
                _drawings.clear()
            _drawings[(N, a)] = buf.getvalue()
        return _drawings[(N, a)]
