import argparse
import sys
import os

def main():
    parser = argparse.ArgumentParser(
        description="⚡ QuantumShield Reverse Proxy — post-quantum key exchange for a payment app (ML-KEM-768)"
    )
    parser.add_argument(
        "--port", "-p",
        type=int,
        default=8443,
        help="Port to run the QuantumShield Reverse Proxy on (default: 8443)"
    )
    parser.add_argument(
        "--upstream", "-u",
        type=str,
        default="http://localhost:3001",
        help="Upstream target application URL (default: http://localhost:3001)"
    )
    parser.add_argument(
        "--mode", "-m",
        choices=["KYBER_PQC", "RSA_ONLY"],
        default="KYBER_PQC",
        help="Protection mode: KYBER_PQC or RSA_ONLY (default: KYBER_PQC)"
    )
    args = parser.parse_args()

    # Interactive prompt if executed directly in a TTY terminal without explicit flags
    if sys.stdin.isatty() and not os.environ.get("NON_INTERACTIVE"):
        has_upstream_flag = any(a in sys.argv for a in ["--upstream", "-u"])
        has_port_flag = any(a in sys.argv for a in ["--port", "-p"])
        has_mode_flag = any(a in sys.argv for a in ["--mode", "-m"])

        if not (has_upstream_flag and has_port_flag and has_mode_flag):
            print("\n🌐 QuantumShield PQC Reverse Proxy — Setup Wizard")
            print("─────────────────────────────────────────────────")
            if not has_upstream_flag:
                u_in = input(f"Enter target upstream app URL [default: {args.upstream}]: ").strip()
                if u_in:
                    args.upstream = u_in
            if not has_port_flag:
                p_in = input(f"Enter proxy listening port [default: {args.port}]: ").strip()
                if p_in and p_in.isdigit():
                    args.port = int(p_in)
            if not has_mode_flag:
                m_in = input("Select initial protection mode ([1] KYBER_PQC (Post-Quantum Safe) / [2] RSA_ONLY) [default: 1]: ").strip()
                if m_in == "2" or m_in.lower() in ["rsa", "2"]:
                    args.mode = "RSA_ONLY"
            print()

    print("=" * 65)
    print("⚡ QuantumShield PQC Reverse Proxy")
    print(f"   Listening on: http://0.0.0.0:{args.port}")
    print(f"   Forwarding to: {args.upstream}")
    print(f"   Initial Mode: {args.mode}")
    print("   Standard: NIST FIPS 203 (ML-KEM-768)")
    print("=" * 65)

    os.environ["PROXY_PORT"] = str(args.port)
    os.environ["UPSTREAM_URL"] = args.upstream
    os.environ["PROXY_MODE"] = args.mode
    if args.mode == "KYBER_PQC":
        os.environ["PQC_ENABLED"] = "true"

    from .proxy_server import proxy_app, PROXY_STATE
    PROXY_STATE["mode"] = args.mode

    proxy_app.run(host="0.0.0.0", port=args.port, debug=False)

if __name__ == "__main__":
    main()
