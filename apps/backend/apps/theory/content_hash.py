"""The one place that decides whether two questions are the same question.

``updated_at`` moves on every save, including a re-import that rewrote a row with identical values, and only fields a learner can see take part: every reported change costs a download.
"""

from __future__ import annotations

import hashlib
import json


def build_question_content_hash(
    *,
    text: str,
    correct_answer: str,
    explanation: str,
    points: int,
    scope: str,
    category: str,
    media_url: str,
    options: list[dict],
) -> str:
    payload = {
        "text": text or "",
        "correctAnswer": correct_answer or "",
        "explanation": explanation or "",
        "points": int(points),
        "scope": scope or "",
        "category": category or "",
        "mediaUrl": media_url or "",
        # Sorted by the stored order, so the same question hashes the same way
        # no matter how the rows came back from the database.
        "options": [
            {"key": option["key"], "label": option["label"], "order": int(option["order"])}
            for option in sorted(options, key=lambda option: int(option["order"]))
        ],
    }
    encoded = json.dumps(payload, sort_keys=True, ensure_ascii=False, separators=(",", ":"))
    return hashlib.sha256(encoded.encode("utf-8")).hexdigest()[:32]
