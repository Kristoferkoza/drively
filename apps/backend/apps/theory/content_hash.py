"""The one place that decides whether two questions are the same question.

A phone that already holds the catalog needs to know which questions changed.
``updated_at`` cannot answer that: it moves on every save, including a re-import
that rewrote a row with identical values, which would make an unchanged catalog
look like a full replacement to every device.

Only fields a learner can actually see take part. Anything else would report a
change nobody would notice, and every reported change costs a download.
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
