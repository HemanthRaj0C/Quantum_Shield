"""In-memory sessions that link the laptop dashboard to a phone over a QR code."""

import threading
import uuid
from collections import OrderedDict

from channel_crypto import MODES

MAX_SESSIONS = 200


class SessionManager:
    def __init__(self):
        self._sessions: OrderedDict[str, dict] = OrderedDict()
        self._lock = threading.Lock()

    def create_session(self) -> dict:
        session = {"session_id": f"QS-{uuid.uuid4().hex[:8].upper()}", "mode": "classical", "transactions": []}
        with self._lock:
            self._sessions[session["session_id"]] = session
            while len(self._sessions) > MAX_SESSIONS:
                self._sessions.popitem(last=False)
        return session

    def get_session(self, session_id: str) -> dict | None:
        return self._sessions.get(session_id)

    def set_mode(self, session: dict, mode: str) -> None:
        if mode not in MODES:
            raise ValueError("mode must be classical, hybrid or quantum_safe")
        session["mode"] = mode

    def add_transaction(self, session: dict, record: dict) -> dict:
        with self._lock:
            record["session_tx_id"] = uuid.uuid4().hex
            session["transactions"] = (session["transactions"] + [record])[-20:]
        return record


session_manager = SessionManager()
