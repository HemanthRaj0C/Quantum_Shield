"""
session_manager.py
──────────────────────────────────────────────────────────────────────────────
In-memory session manager for live QR-code payment demonstration.

Allows mobile phones to submit payments via /pay/<session_id>, which are
encrypted and attacked in real-time. The laptop dashboard (/live) polls for
new transactions and renders live attack animations.
──────────────────────────────────────────────────────────────────────────────
"""

import uuid
from typing import Dict, Any, List

class SessionManager:
    def __init__(self):
        # session_id -> { "session_id": str, "mode": str, "transactions": List[dict] }
        self.sessions: Dict[str, Dict[str, Any]] = {}

    def create_session(self) -> str:
        session_id = f"QS-{uuid.uuid4().hex[:6].upper()}"
        self.sessions[session_id] = {
            "session_id": session_id,
            "mode": "classical",  # default mode: classical RSA-2048
            "transactions": [],
            "created_at": str(uuid.uuid4()),
        }
        return session_id

    def get_session(self, session_id: str) -> Dict[str, Any]:
        if session_id not in self.sessions:
            # Auto-create if requested directly
            self.sessions[session_id] = {
                "session_id": session_id,
                "mode": "classical",
                "transactions": [],
                "created_at": str(uuid.uuid4()),
            }
        return self.sessions[session_id]

    def set_mode(self, session_id: str, mode: str) -> bool:
        if mode not in ["classical", "hybrid", "quantum_safe"]:
            return False
        session = self.get_session(session_id)
        session["mode"] = mode
        return True

    def add_transaction(self, session_id: str, txn_result: Dict[str, Any]) -> Dict[str, Any]:
        session = self.get_session(session_id)
        session["transactions"].append(txn_result)
        return txn_result

# Global singleton
session_manager = SessionManager()
