# Zeroth Review — likely panel questions

For the team only. Answer in your own words.

## Questions about your July review deck

That deck says things the code does not do. If asked, correct it plainly: "We tested it and found this; Phase II fixes it."

| The July deck said | What we found (fixed on 2026-12-14 where noted) |
|---|---|
| Shor's runs live on payment data with an 8-qubit circuit | Then: trial division with a delay. Now: Qiskit order-finding runs on the captured payment, 9 qubits, tiny keys only |
| Kyber mode encrypts with AES-256-GCM | Then: XOR. Now fixed: AES-256-GCM with an HKDF-derived key |
| Zero code changes in the merchant app | The checkout still does the encryption itself. Do not claim zero change |
| About 50× faster key generation, with other fixed timings | Quote a number from a benchmark run on the day; it varies from run to run |
| Live updates by Server-Sent Events | The page polls the server |
| quantumshield-proxy is published on PyPI | Not verified. Check before repeating it |
| Kyber gives 184 bits of quantum security | Say "NIST security category 3" |

## Questions about the latest news

**Has RSA-2048 been broken?**
No. No properly generated RSA-2048 key has been factored. What has changed is the estimate of the machine needed: about 20 million qubits (2019), under 1 million (2025), under 100,000 (2026 preprint, not yet peer reviewed). No such machine exists.

**Your Zeroth Review slide shows a different attack. What does the app do now?**
It runs Shor's order-finding on a simulator against a tiny RSA key (N from 143 to 247) taken from the captured
request, rebuilds the private key and decrypts the payment. Say also that ordinary trial division breaks keys
this small: the point is the method, not the key size.

**What exactly does NIST say?**
NIST IR 8547 (final, October 2026): RSA-2048 and today's elliptic-curve methods are deprecated after 2030 and disallowed after 2035. Deprecated means still usable, but you accept the risk.

**Did an AI just break ML-KEM?**
No. On 30 November 2026 Anthropic published new quantum algorithms against the lattice problems underneath ML-KEM and ML-DSA. Its own notes say they are not practical for the sizes ML-KEM and ML-DSA use. It is early; researchers are still studying whether it can be improved.

**Then why still use ML-KEM?**
It is the current standard and nothing practical breaks it. We keep algorithms replaceable. Be careful: hybrid TLS would **not** save us from a quantum break of ML-KEM, because the other half (X25519) also falls to a quantum computer.

**Is SLH-DSA switching working?**
Not built, and not yet tested in Go. It is a Phase II objective.

## Slides you removed (panel may still ask)

The rubric gives 15 marks for Phase I panel comments and 10 for task allocation. Be ready to answer both aloud, and fill the role columns in the work plan document.

## Questions about Phase II

**Cloudflare, nginx and others already do post-quantum TLS. What is new?**
The TLS part is not new, and we do not claim it. Our work combines it with payment protection (phone-signed approval, card vault) and proves each protection with attack tests and measurements.

**Is the system fully quantum-safe?**
No. Key exchange is protected, so recorded traffic cannot be opened later. The website certificate is still classical, because browsers do not yet accept post-quantum certificates.

**Why hybrid, not ML-KEM alone?**
An attacker has to break both X25519 and ML-KEM. If the newer method has a flaw, the classical one still protects against today's attackers. SIKE, a post-quantum candidate, was broken in 2022.

**Why ML-KEM?**
It is NIST's finalised standard for key exchange (FIPS 203) and current browsers support it. NIST has also selected HQC as a backup.

**Can your Shor's break RSA-2048?**
No. We run it on a simulator for small numbers. It shows the method; it is not a threat to real keys.

**Was RSA-2048 not factored with a D-Wave machine in 2024?**
Only a specially built number whose two primes differed in two bits, which ordinary methods also factor quickly. It is not a break of RSA-2048.

**What if the browser is infected and changes the amount?**
The phone shows the amount the gateway received, so the user sees the changed value and rejects it. A change made after approval fails the signature check. Malware that stays under both approval limits is not stopped.

**The gateway can see card numbers. Is that not a risk?**
Yes, it is a trusted component. It runs beside the application, and its administration is reachable only from that machine. The merchant application behind it never receives the card number.

**Why Go for the gateway?**
Its standard library already has hybrid TLS, ML-KEM and ML-DSA, so we do not write our own cryptography.

**How will you show it works?**
A script attacks the system with and without the gateway and prints pass or fail for each attack.
