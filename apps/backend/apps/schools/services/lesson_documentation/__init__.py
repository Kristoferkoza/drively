"""Lesson documentation (legally critical: signatures, audit, amendments, locking).

The module was split from a single file into a package for readability. This is a facade
preserving the existing API - imports `from apps.schools.services.lesson_documentation
import X` keep working unchanged (including the private helpers used in tests).

Layers (no import cycles):
- extractors  - reading fields off a lesson (leaf)
- access      - can_* permission checks (leaf)
- entry_state - state/update of the official entry and of the teaching note
- audit       - writing and reading the audit trail
- completion  - creating the documentation once a lesson is completed
- payload     - building the view and export payload
- card        - aggregate card of the lessons conducted for a student (SCH-DOC-001)
- completeness - course documentation export readiness validator (DOC-002, wired into card.py)
- amendments  - amendments (request/approval/rejection, hash of the old value)
- mutations   - editing, instructor/student signatures, entry locking
- purge       - deliberate destruction of documentation (PROTECT-guarded)
"""

from .access import (
    apply_outstanding_documentation_scope,
    can_correct_lesson_official_entry,
    can_edit_lesson_official_entry,
    can_edit_lesson_teaching_note,
    can_export_lesson_official_entry,
    can_lock_lesson_official_entry,
    can_sign_lesson_official_entry,
    can_view_lesson_documentation,
    can_view_lesson_documentation_audit_log,
    can_view_lesson_teaching_note,
)
from .amendments import (
    LESSON_ENTRY_AMENDMENT_FIELDS,
    _hash_old_value,
    _normalize_value_for_hash,
    _parse_amendment_value,
    approve_lesson_entry_amendment,
    get_lesson_entry_amendment_fields,
    get_lesson_entry_amendments_queryset,
    reject_lesson_entry_amendment,
    request_lesson_entry_amendment,
)
from .audit import (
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

__all__ = [
    "CompletenessStatus",
    "LESSON_ENTRY_AMENDMENT_FIELDS",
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
    "can_correct_lesson_official_entry",
    "can_edit_lesson_official_entry",
    "can_edit_lesson_teaching_note",
    "can_export_lesson_official_entry",
    "can_lock_lesson_official_entry",
    "can_sign_lesson_official_entry",
    "can_view_lesson_documentation",
    "can_view_lesson_documentation_audit_log",
    "can_view_lesson_teaching_note",
    "confirm_lesson_official_entry_student_signature",
    "ensure_lesson_completion_documentation",
    "evaluate_enrollment_documentation_completeness",
    "get_lesson_documentation_audit_log_queryset",
    "get_lesson_entry_amendment_fields",
    "get_lesson_entry_amendments_queryset",
    "lock_lesson_official_entry",
    "purge_lesson_documentation",
    "record_lesson_documentation_audit_event",
    "reject_lesson_entry_amendment",
    "request_lesson_entry_amendment",
    "sign_lesson_official_entry_as_instructor",
    "update_lesson_documentation",
]
