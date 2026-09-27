"""The student's own theory practice, shown to the school as a signal.

The theory account is global while the permission is not, so staff reach it only through an enrollment they already see, and it stays a signal: the statutory flags remain a human decision, because passing Drively's question bank is not passing the exam the law means.
"""

from apps.theory.models import ExamSession, ExamSessionStatus
from apps.theory.services.exam_session_payloads import calculate_result

# Enough attempts to say something about a trend, few enough to stay readable.
RECENT_SESSION_LIMIT = 5


def build_theory_practice_signal(enrollment) -> dict:
    """Summarise the student's finished theory exams for the school panel."""
    sessions = list(
        ExamSession.objects.filter(
            user=enrollment.user,
            status=ExamSessionStatus.FINISHED,
        )
        .prefetch_related("answers")
        .order_by("-finished_at", "-created_at")[:RECENT_SESSION_LIMIT]
    )

    attempts = []
    for session in sessions:
        result = calculate_result(session)
        attempts.append(
            {
                "finishedAt": session.finished_at,
                "score": result["score"],
                "maxScore": result["maxScore"],
                "passScore": result["passScore"],
                "passed": result["passed"],
                "category": session.license_category_id,
            }
        )

    passed_count = sum(1 for attempt in attempts if attempt["passed"])
    best_score = max((attempt["score"] for attempt in attempts), default=0)

    return {
        "attempts": attempts,
        "attemptCount": len(attempts),
        "passedCount": passed_count,
        "bestScore": best_score,
        "lastAttemptAt": attempts[0]["finishedAt"] if attempts else None,
        # Stated in the payload so the panel never has to decide it, and so the
        # contract itself records why the numbers do not move anything.
        "isFormalReadiness": False,
    }
