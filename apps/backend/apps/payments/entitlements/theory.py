from django.utils import timezone

from apps.payments.constants import PREMIUM_ACCESS_ENTITLEMENT

from .queries import user_has_active_entitlement, user_has_theory_access


def get_theory_free_exam_attempts_remaining(user, *, today=None) -> int:
    if user_has_theory_access(user):
        return 999

    from apps.theory.models import ExamSession

    current_day = today or timezone.localdate()
    used_attempts = ExamSession.objects.filter(
        user=user,
        started_at__date=current_day,
    ).count()
    return max(0, 1 - used_attempts)


def get_theory_access_status(user) -> dict:
    has_access = user_has_theory_access(user)
    remaining = get_theory_free_exam_attempts_remaining(user)
    return {
        "hasTheoryAccess": has_access,
        "hasPremiumAccess": user_has_active_entitlement(user, PREMIUM_ACCESS_ENTITLEMENT),
        "freeExamAttemptsPerDay": 1,
        "freeExamAttemptsRemainingToday": remaining if not has_access else 999,
        "canCreateExamSession": has_access or remaining > 0,
    }
