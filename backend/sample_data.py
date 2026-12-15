"""Random synthetic payment details for filling the demo forms. Nothing here is real."""

import datetime
import random

from transaction_factory import load_transactions


def test_card_number() -> str:
    """A random 16-digit number that passes the Luhn check."""
    digits = [4] + [random.randrange(10) for _ in range(14)]
    total = sum(sum(divmod(d * (2 if i % 2 == 0 else 1), 10)) for i, d in enumerate(digits))
    digits.append((10 - total % 10) % 10)
    number = "".join(map(str, digits))
    return " ".join(number[i:i + 4] for i in range(0, 16, 4))


def sample_payment() -> dict:
    txn = random.choice(load_transactions())
    today = datetime.date.today()
    return {
        "sender_name": txn["sender_name"],
        "sender_account": txn["sender_account"],
        "receiver_name": txn["receiver_name"],
        "receiver_account": txn["receiver_account"],
        "amount": txn["amount"],
        "bank": txn["bank"],
        "card_number": test_card_number(),
        "expiry": f"{random.randint(1, 12):02d}/{(today.year + random.randint(1, 4)) % 100:02d}",
        "cvv": f"{random.randrange(1000):03d}",
        "upi_id": f"{txn['sender_name'].split()[0].lower()}@{txn['bank'].split()[0].lower()}",
    }
