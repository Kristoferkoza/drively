"""Lesson documentation: signatures, audit, amendments and locking.

A facade re-exporting what consumers import; everything else comes from its own submodule. Layers in dependency order, so there are no cycles: extractors, access, entry_state, audit, completion, payload, card, completeness, amendments, mutations, student_signature, purge.
"""

from .access import (
    apply_outstanding_documentation_scope,
    can_lock_lesson_official_entry,
    can_view_lesson_documentation,
)
from .amendment_resolution import approve_lesson_entry_amendment, reject_lesson_entry_amendment
from .amendments import (
    _hash_old_value,
    _normalize_value_for_hash,
    _parse_amendment_value,
    get_lesson_entry_amendment_fields,
    get_lesson_entry_amendments_queryset,
    get_lesson_status_amendment_options,
    request_lesson_entry_amendment,
)
from .audit import (
    collapse_consecutive_views,
    get_lesson_documentation_audit_log_queryset,
    record_lesson_documentation_audit_event,
)
from .card import build_enrollment_documentation_card_payload
from .completeness import (
    CompletenessStatus,
    evaluate_enrollment_documentation_completeness,
)
from .completion import ensure_lesson_completion_documentation
from .entry_state import (
    _build_signature_readiness_errors,
    _is_official_entry_frozen,
)
from .extractors import (
    _get_duration_minutes_from_times,
)
from .lookup import require_lesson_documentation_access
from .mutations import (
    confirm_lesson_official_entry_student_signature,
    lock_lesson_official_entry,
    sign_lesson_official_entry_as_instructor,
    update_lesson_documentation,
)
from .payload import (
    build_lesson_documentation_export_payload,
    build_lesson_documentation_payload,
)
from .purge import purge_lesson_documentation
from .student_signature import (
    get_student_lesson_cards_awaiting_signature,
    sign_lesson_official_entry_as_student,
)

__all__ = [
    "CompletenessStatus",
    "_build_signature_readiness_errors",
    "_get_duration_minutes_from_times",
    "_hash_old_value",
    "_is_official_entry_frozen",
    "_normalize_value_for_hash",
    "_parse_amendment_value",
    "apply_outstanding_documentation_scope",
    "approve_lesson_entry_amendment",
    "build_enrollment_documentation_card_payload",
    "build_lesson_documentation_export_payload",
    "build_lesson_documentation_payload",
    "can_lock_lesson_official_entry",
    "can_view_lesson_documentation",
    "collapse_consecutive_views",
    "confirm_lesson_official_entry_student_signature",
    "ensure_lesson_completion_documentation",
    "evaluate_enrollment_documentation_completeness",
    "get_lesson_documentation_audit_log_queryset",
    "get_lesson_entry_amendment_fields",
    "get_lesson_entry_amendments_queryset",
    "get_lesson_status_amendment_options",
    "get_student_lesson_cards_awaiting_signature",
    "lock_lesson_official_entry",
    "purge_lesson_documentation",
    "record_lesson_documentation_audit_event",
    "reject_lesson_entry_amendment",
    "request_lesson_entry_amendment",
    "require_lesson_documentation_access",
    "sign_lesson_official_entry_as_instructor",
    "sign_lesson_official_entry_as_student",
    "update_lesson_documentation",
]
