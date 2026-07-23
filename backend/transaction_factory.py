import json
import os

# data/ lives inside backend/ — resolve relative to this file's directory
_BASE_DIR = os.path.dirname(os.path.abspath(__file__))
_DEFAULT_PATH = os.path.join(_BASE_DIR, "data", "mock_transactions.json")


def load_transactions(path: str = _DEFAULT_PATH) -> list[dict]:
    """Load all synthetic UPI transactions from JSON file."""
    with open(path) as f:
        return json.load(f)


def serialize_transaction(txn: dict) -> bytes:
    """
    Convert a transaction dict to bytes for use as encryption input.
    Keys are sorted so the same transaction always produces identical bytes —
    important for reproducible benchmark timing.
    """
    return json.dumps(txn, sort_keys=True).encode("utf-8")


def get_transaction_summary(txn: dict) -> str:
    """Human-readable one-liner for a transaction (used in UI display)."""
    return (
        f"{txn['transaction_type']} | "
        f"{txn['sender_name']} → {txn['receiver_name']} | "
        f"₹{txn['amount']:,} | "
        f"{txn['bank']}"
    )


# Quick self-test when run directly
if __name__ == "__main__":
    txns = load_transactions()
    print(f"✅ Loaded {len(txns)} transactions")
    sample = txns[0]
    print(f"   First: {get_transaction_summary(sample)}")
    data = serialize_transaction(sample)
    print(f"   Serialized size: {len(data)} bytes")
    print(f"   Preview: {data[:80]}...")
    assert len(txns) == 1000, "Expected exactly 1000 transactions"
    print("✅ All assertions passed — M1 complete")
