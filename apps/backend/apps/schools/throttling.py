from apps.common.throttling import AtomicScopedRateThrottle

from .selectors.common import get_school_id_for_reference


def build_school_media_throttle_ident(user_pk, school_pk):
    """The bucket identity shared by the throttle and the ``mediaLimits`` payload, keyed on
    the school's pk because the URL accepts a uuid or a slug for the same school.
    """

    return f"{user_pk}:{school_pk}"


class SchoolUserScopedRateThrottle(AtomicScopedRateThrottle):
    """Rate-limit school media mutations per authenticated user and school."""

    def get_cache_key(self, request, view):
        school_ref = view.kwargs.get("school_uuid")
        if not request.user or not request.user.is_authenticated or not school_ref:
            return None

        school_id = get_school_id_for_reference(school_ref)
        if school_id is None:
            return None

        return self.cache_format % {
            "scope": self.scope,
            "ident": build_school_media_throttle_ident(request.user.pk, school_id),
        }
