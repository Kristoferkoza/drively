EXAM_TOTAL_SECONDS = 25 * 60
PASS_SCORE = 68
BASIC_READ_SECONDS = 20
BASIC_ANSWER_SECONDS = 15
SPECIALIST_TOTAL_SECONDS = 50

EXAM_SESSION_BLUEPRINT = (
    {"scope": "basic", "points": 3, "count": 10},
    {"scope": "basic", "points": 2, "count": 6},
    {"scope": "basic", "points": 1, "count": 4},
    {"scope": "specialist", "points": 3, "count": 6},
    {"scope": "specialist", "points": 2, "count": 4},
    {"scope": "specialist", "points": 1, "count": 2},
)

MAX_SCORE = sum(entry["points"] * entry["count"] for entry in EXAM_SESSION_BLUEPRINT)
TOTAL_QUESTIONS = sum(entry["count"] for entry in EXAM_SESSION_BLUEPRINT)
