from django.utils import timezone

from apps.payments.constants import (
    FREE_THEORY_EXAM_ATTEMPTS_PER_DAY,
    PREMIUM_ACCESS_ENTITLEMENT,
    THEORY_ACCESS_ENTITLEMENT,
)

from .queries import (
    get_furthest_entitlement_expiry,
    user_has_active_entitlement,
    user_has_theory_access,
)


def get_theory_free_exam_attempts_remaining(user, *, today=None) -> int:
    """The day's free exams left unused, whatever access the user holds; weighing access is the caller's."""
    from apps.theory.models import ExamSession

    current_day = today or timezone.localdate()
    used_attempts = ExamSession.objects.filter(
        user=user,
        started_at__date=current_day,
        free_attempt=True,
    ).count()
    return max(0, FREE_THEORY_EXAM_ATTEMPTS_PER_DAY - used_attempts)


def get_theory_access_status(user) -> dict:
    has_access = user_has_theory_access(user)
    remaining = get_theory_free_exam_attempts_remaining(user)
    return {
        "hasTheoryAccess": has_access,
        "hasPremiumAccess": user_has_active_entitlement(user, PREMIUM_ACCESS_ENTITLEMENT),
        "freeExamAttemptsPerDay": FREE_THEORY_EXAM_ATTEMPTS_PER_DAY,
        "freeExamAttemptsRemainingToday": remaining if not has_access else 999,
        "canCreateExamSession": has_access or remaining > 0,
        "canUseAcceleratedExam": has_access,
        # Null covers both "no access" and "access without an end", so the
        # client reads it together with the two booleans above.
        "theoryAccessExpiresAt": get_furthest_entitlement_expiry(
            user,
            THEORY_ACCESS_ENTITLEMENT,
            PREMIUM_ACCESS_ENTITLEMENT,
        ),
        "premiumAccessExpiresAt": get_furthest_entitlement_expiry(
            user,
            PREMIUM_ACCESS_ENTITLEMENT,
        ),
    }
