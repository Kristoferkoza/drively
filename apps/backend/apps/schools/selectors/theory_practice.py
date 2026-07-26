"""The student's own theory practice, shown to the school as a signal (L26-TEO-02).

A student has **one global theory account** in `apps.theory` — it exists whether
or not any school is involved. That is exactly why this module is careful about
two things:

* **Scope.** Staff read this through an enrollment they may already see. The
  account is global; the permission is not. Reaching it any other way would let
  one school read a person's practice because another school trains them.
* **Status.** This is a signal, never the source of formal readiness. The
  statutory flags (`theory_completed`, `internal_theory_exam_passed`) stay a
  human decision — the 2026-07-16 decision recorded in the backlog, and the only
  defensible one: passing Drively's question bank is not passing the exam the
  law means.

The panel therefore learns "this person has been practising and how it goes",
and nothing about it changes a single readiness checkbox.
"""

from apps.theory.models import ExamSession, ExamSessionStatus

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
        answers = list(session.answers.all())
        score = sum(answer.awarded_points for answer in answers)
        attempts.append(
            {
                "finishedAt": session.finished_at,
                "score": score,
                "maxScore": session.max_score,
                "passScore": session.pass_score,
                "passed": score >= session.pass_score,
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
