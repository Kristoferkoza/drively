"""Pins every read of a school's rows that narrows no further.

Filtering by school is the tenant floor, not the answer to "whose rows": a
member scoped to a branch or to their own work sees less than the school does,
and the object-scope engine is where that is decided. Code that filters by
school and stops there is reading a model nobody owns (a price list, an
announcement), keyed to the person the row is already about, or making a
deliberate exception, and all three deserve to be written down rather than
rediscovered by the next audit.

Three layers are walked: the views, the services they call and the
serializers that shape the answer. Each read is judged on its own: a queryset
filtered by school passes when it reaches the engine inside the same
expression or through the name it is bound to, so a function that narrows one
of its reads does not vouch for the others. The selectors are not walked,
because they are the engine's own home. They are read twice over: to grow the
set of helpers that count as narrowing, so code reaching the engine through
one of them passes, and to name the ones that never reach it, so a view
handing ``membership.school`` to one of those is a school-wide read of its
own.

Companion to ``test_scope_escape_call_sites.py``, which pins the other
direction: the reads allowed past the tenant floor itself.
"""

import ast
from pathlib import Path

SCHOOLS_ROOT = Path(__file__).resolve().parents[2] / "apps" / "schools"
SELECTORS_ROOT = SCHOOLS_ROOT / "selectors"
# The three layers a request passes through. The selectors are the engine's
# own home and are read to grow the helper set rather than audited here.
AUDITED = ("api", "services", "serializers")

# The engine that answers "whose rows". A selector reaching one of these counts
# as narrowing too, which is how a view narrowing through a selector passes.
ENGINE = frozenset(
    {
        "apply_branch_scope",
        "apply_branch_scope_or_own",
        "apply_branch_scope_or_unfiled",
        "apply_instructor_lesson_scope",
        "apply_outstanding_documentation_scope",
        "apply_staff_scope",
        "apply_student_scope",
        "can_view_lesson_documentation",
        "enrollment_reach",
        "get_scoped_enrollment_ids",
        "instructor_within_branch_scope",
        "visible_enrollments",
        "visible_lessons",
        "visible_to",
        "within_branch_scope",
    }
)

# The school-wide reads, each with the reason it is one. A model with no branch
# and no owner has nothing to narrow by; the rest are rulings. A method is
# named as ``Class.method``, because ``get`` alone would licence every view in
# the module.
SCHOOL_WIDE_BY_DESIGN = {
    "api/analytics.py": {
        "SchoolFunnelView.get": "a funnel about the whole centre, behind its own gate",
        "SchoolReviewQualityView.get": "reviews are written about the school, and a branch has none of its own",
    },
    "api/announcements.py": {
        "SchoolAnnouncementDetailView.delete": "an announcement carries no branch and no owner, so the school is the whole scope",
        "SchoolAnnouncementDetailView.patch": "an announcement carries no branch and no owner, so the school is the whole scope",
        "SchoolAnnouncementListCreateView.get": "an announcement carries no branch and no owner, so the school is the whole scope",
    },
    "api/branches.py": {
        "SchoolBranchDetailView.get": "the school's own branch structure, which a narrower reach cannot weaken",
    },
    "api/exams.py": {
        "SchoolCourseExamExaminerOptionsView.get": "the same population the write accepts, so the picker offers nothing the sheet would refuse",
    },
    "api/finances.py": {
        "SchoolManagerialFinanceView.get": "a managerial report about the whole centre, behind a school-wide finance gate",
    },
    "api/join_requests.py": {
        "SchoolStaffJoinRequestApproveView.post": "the applicant has no membership yet, so their own request is the only scope",
        "SchoolStaffJoinRequestListView.get": "the applicant has no membership yet, so their own request is the only scope",
        "SchoolStaffJoinRequestRejectView.post": "the applicant has no membership yet, so their own request is the only scope",
    },
    "api/pricing.py": {
        "SchoolCourseOfferDeactivateView.post": "one price list per school, with no branch",
        "SchoolCourseOfferDetailView.delete": "one price list per school, with no branch",
        "SchoolCourseOfferListCreateView.get": "one price list per school, with no branch",
    },
    "api/services.py": {
        "SchoolServiceDeactivateView.post": "one service catalogue per school, with no branch",
        "SchoolServiceDetailView.delete": "one service catalogue per school, with no branch",
        "SchoolServiceListCreateView.get": "one service catalogue per school, with no branch",
        "SchoolServiceListCreateView.post": "one service catalogue per school, with no branch",
    },
    "api/staff.py": {
        "SchoolPermissionCatalogView.get": "the school's own branch structure, which a narrower reach cannot weaken",
        "SchoolStaffListView.get": "the applicant has no membership yet, so their own request is the only scope",
        "SchoolStaffPermissionsView.patch": "the school's own branch structure, which a narrower reach cannot weaken",
    },
    "api/students.py": {
        "SchoolStudentEnrollmentCreateView._get_offer": "one price list per school, with no branch",
    },
    "api/training_register.py": {
        "SchoolTrainingRegisterView.get": "a statutory report about the whole centre, behind a school-wide gate",
    },
    "serializers/enrollments/create.py": {
        "CourseEnrollmentCreateSerializer._build_selected_service_addons": "the buyer has no membership, so the offer's own school is the only scope there is",
    },
    "serializers/exams.py": {
        "CourseExamWriteSerializer._resolve_examiner": "keyed to the examiner the sheet names, offered from the same population the write accepts",
    },
    "serializers/membership.py": {
        "SchoolMembershipDetailSerializer.get_passRate": "the pass rate and the public reviews are published about the school, and a branch has none of its own",
        "SchoolMembershipDetailSerializer.get_rating": "the pass rate and the public reviews are published about the school, and a branch has none of its own",
        "SchoolMembershipDetailSerializer.get_reviewCount": "the pass rate and the public reviews are published about the school, and a branch has none of its own",
    },
    "serializers/pricing.py": {
        "SchoolCourseOfferWriteSerializer.validate": "a uniqueness check that saw one branch would accept a duplicate",
    },
    "serializers/services.py": {
        "SchoolServiceWriteSerializer._validate_unique_name": "a uniqueness check that saw one branch would accept a duplicate",
    },
    "serializers/staff/join_requests.py": {
        "SchoolStaffJoinRequestCreateSerializer.validate": "the applicant has no membership yet, so their own request is the only scope",
    },
    "serializers/staff/members.py": {
        "SchoolStaffDetailSerializer.get_activeStudents": "keyed to the staff member the row is about, already inside the caller's reach",
    },
    "serializers/student_practice_balance.py": {
        "build_school_student_practice_balance": "keyed to the enrollment the balance is about",
    },
    "serializers/student_wait_estimates.py": {
        "build_school_student_wait_estimate": "keyed to the instructor the estimate is about",
        "get_instructor_active_students_count": "keyed to the instructor the estimate is about",
    },
    "serializers/vehicles.py": {
        "SchoolVehicleWriteSerializer.validate": "a uniqueness check that saw one branch would accept a duplicate",
    },
    "services/authority_report.py": {
        "build_annual_report": "a statutory report about the whole centre, behind a school-wide gate",
        "build_participants_report": "a statutory report about the whole centre, behind a school-wide gate",
    },
    "services/availability.py": {
        "_build_conflict_windows_for_validated_data": "the per-instructor callers prove reach first, and the school-level preview passing no instructor is a queued defect rather than a decision",
        "_build_proposed_slots_with_created_date_exception": "the per-instructor callers prove reach first, and the school-level preview passing no instructor is a queued defect rather than a decision",
        "_get_current_availability_slots": "the per-instructor callers prove reach first, and the school-level preview passing no instructor is a queued defect rather than a decision",
        "build_proposed_availability_slots": "the per-instructor callers prove reach first, and the school-level preview passing no instructor is a queued defect rather than a decision",
        "delete_availability_date_exception": "the per-instructor callers prove reach first, and the school-level preview passing no instructor is a queued defect rather than a decision",
        "get_availability_conflicting_lessons": "the per-instructor callers prove reach first, and the school-level preview passing no instructor is a queued defect rather than a decision",
        "is_lesson_within_availability": "the per-instructor callers prove reach first, and the school-level preview passing no instructor is a queued defect rather than a decision",
        "replace_availability_slots": "the per-instructor callers prove reach first, and the school-level preview passing no instructor is a queued defect rather than a decision",
    },
    "services/bookable_slot_generation.py": {
        "_get_active_bookable_slots": "keyed to one instructor, resolved inside the caller's reach first",
        "_get_scheduled_instructor_lessons": "keyed to one instructor, resolved inside the caller's reach first",
        "generate_instructor_bookable_slot_preview": "keyed to one instructor, resolved inside the caller's reach first",
    },
    "services/bookable_slots.py": {
        "_get_active_bookable_slot_ranges_for_date": "keyed to one instructor, resolved inside the caller's reach first",
        "_get_available_ranges_for_slot_window": "keyed to one instructor, resolved inside the caller's reach first",
        "_get_existing_slots_for_commit": "keyed to one instructor, resolved inside the caller's reach first",
        "_get_instructor_lesson_ranges_for_date": "keyed to one instructor, resolved inside the caller's reach first",
        "reschedule_bookable_lesson_slot": "keyed to one instructor, resolved inside the caller's reach first",
    },
    "services/branches.py": {
        "resolve_creation_branch": "the school's own branch structure, and the reach is checked inside",
    },
    "services/calendar.py": {
        "build_school_calendar_range": "keyed to one instructor, resolved inside the caller's reach first",
        "get_calendar_teaching_instructors": "keyed to one instructor, resolved inside the caller's reach first",
    },
    "services/completion_certificates.py": {
        "_next_certificate_number": "the certificate number is a per-school sequence, so a narrowed count would repeat one",
    },
    "services/documents.py": {
        "ensure_school_course_documents": "a maintenance pass over every course the school has",
    },
    "services/instructor_notifications.py": {
        "get_school_student_manager_users": "the school's own staff structure, which a narrower reach cannot weaken",
    },
    "services/lesson_daily_limit.py": {
        "describe_documented_daily_practice_excess": "the daily cap counts the learner's whole day, and a narrowed count would let them exceed it",
        "validate_daily_practice_limit": "the daily cap counts the learner's whole day, and a narrowed count would let them exceed it",
    },
    "services/lesson_documentation/amendments.py": {
        "_get_lesson_entry_amendment_for_resolution": "the caller proves reach through can_view_lesson_documentation",
        "get_lesson_entry_amendments_queryset": "the caller proves reach through can_view_lesson_documentation",
    },
    "services/lesson_documentation/audit.py": {
        "get_lesson_documentation_audit_log_queryset": "the caller proves reach through can_view_lesson_documentation",
    },
    "services/lesson_documentation/card.py": {
        "build_enrollment_documentation_card_payload": "the caller proves reach through can_view_lesson_documentation",
    },
    "services/lesson_documentation/lookup.py": {
        "get_lesson_for_documentation_write": "the caller proves reach through can_view_lesson_documentation",
    },
    "services/lesson_slots.py": {
        "_get_active_bookable_lesson_slots": "keyed to one instructor, resolved inside the caller's reach first",
        "_get_active_vehicles_for_category": "keyed to one instructor, resolved inside the caller's reach first",
        "_get_scheduled_instructor_lessons": "keyed to one instructor, resolved inside the caller's reach first",
        "_get_scheduled_lessons_for_vehicles": "keyed to one instructor, resolved inside the caller's reach first",
        "_get_scheduled_student_lessons": "keyed to one instructor, resolved inside the caller's reach first",
        "build_instructor_lesson_slot_days": "keyed to one instructor, resolved inside the caller's reach first",
        "resolve_student_bookable_slot_context": "keyed to one instructor, resolved inside the caller's reach first",
    },
    "services/membership.py": {
        "reject_last_full_access_removal": "the school's own staff structure, which a narrower reach cannot weaken",
        "reject_last_full_access_status_change": "the school's own staff structure, which a narrower reach cannot weaken",
    },
    "services/message_templates.py": {
        "build_template_list": "one set of message wordings per school, with no branch",
        "get_template": "one set of message wordings per school, with no branch",
    },
    "services/office_tasks.py": {
        "create_office_task": "the branch is chosen by resolve_creation_branch, inside the creator's reach",
    },
    "services/roster_import.py": {
        "plan_instructor_import": "an import path with no request to scope by",
        "plan_student_import": "an import path with no request to scope by",
        "plan_vehicle_import": "an import path with no request to scope by",
    },
    "services/seed_school_exam_attempts.py": {
        "delete_generated_practical_exam_attempts": "a seed path with no request to scope by",
    },
    "services/seed_school_reviews.py": {
        "delete_generated_school_reviews": "a seed path with no request to scope by",
    },
    "services/student_enrollment.py": {
        "resolve_panel_learner_account": "a known address is usable only for somebody already tied to this school, which is the check itself",
    },
    "services/student_instructors.py": {
        "get_assignable_instructor_or_error": "school-wide so a branch can borrow an instructor, and the contact details handed out with each option are a queued defect",
        "get_assignable_instructors": "school-wide so a branch can borrow an instructor, and the contact details handed out with each option are a queued defect",
    },
    "services/student_lesson_booking.py": {
        "_get_student_booking_slot": "keyed to the learner's own booking, not to a staff reach",
        "_get_student_booking_vehicle": "keyed to the learner's own booking, not to a staff reach",
    },
    "services/training_register.py": {
        "current_ordinal": "a statutory report about the whole centre, behind a school-wide gate",
    },
    "services/weekly_analytics_report.py": {
        "_build_weekly_report": "a scheduled report with no request to scope by",
    },
}


def _called_name(node):
    return getattr(node.func, "id", "") or getattr(node.func, "attr", "")


def _called_names(node):
    return {_called_name(inner) for inner in ast.walk(node) if isinstance(inner, ast.Call)}


def _functions(path):
    tree = ast.parse(path.read_text(encoding="utf-8"))
    return {
        node.name: _called_names(node)
        for node in ast.walk(tree)
        if isinstance(node, ast.FunctionDef | ast.AsyncFunctionDef)
    }


def _qualified_functions(node, prefix=""):
    """Every function under ``node`` as ``(qualname, node)``, a method as ``Class.method``."""

    for child in ast.iter_child_nodes(node):
        if isinstance(child, ast.ClassDef):
            yield from _qualified_functions(child, f"{prefix}{child.name}.")
        elif isinstance(child, ast.FunctionDef | ast.AsyncFunctionDef):
            yield f"{prefix}{child.name}", child
            yield from _qualified_functions(child, f"{prefix}{child.name}.")
        else:
            yield from _qualified_functions(child, prefix)


def _own_nodes(function):
    """The nodes of ``function`` itself, stopping at a nested function's door."""

    def walk(node):
        for child in ast.iter_child_nodes(node):
            yield child
            if not isinstance(child, ast.FunctionDef | ast.AsyncFunctionDef):
                yield from walk(child)

    yield from walk(function)


def _selector_bodies():
    bodies = {}
    for path in sorted(SELECTORS_ROOT.rglob("*.py")):
        bodies.update(_functions(path))
    return bodies


def _selector_helpers(bodies):
    """Selectors that reach the engine, so a view calling one has narrowed.

    Grown from the selectors alone: a name collected from the whole package
    would let any same-named method anywhere pass for a scope decision.
    """

    helpers = set(ENGINE)
    while True:
        grown = {
            name for name, called in bodies.items() if name not in helpers and called & helpers
        }
        if not grown:
            return frozenset(helpers)
        helpers |= grown


SELECTOR_BODIES = _selector_bodies()
SCOPE_HELPERS = _selector_helpers(SELECTOR_BODIES)
# The selectors that never reach the engine. Handing one the school reads the
# whole school, the same as writing the filter out in the view.
SCHOOL_WIDE_SELECTORS = frozenset(SELECTOR_BODIES) - SCOPE_HELPERS


# What this does not see: a lookup written as
# `get_object_or_404(Model.objects.select_related(...), school=school, ...)`
# passes the school as a keyword to the lookup rather than to a filter, so a
# read on that shape is outside the list and outside the count.
def _filters_by_school(node) -> bool:
    """Whether this call is ``...filter(school=...)`` or the ``school_id`` form."""

    if not isinstance(node, ast.Call):
        return False
    if getattr(node.func, "attr", "") not in {"filter", "exclude"}:
        return False
    return any(keyword.arg in {"school", "school_id"} for keyword in node.keywords)


def _is_membership_school(node) -> bool:
    """``membership.school``, or the same through ``self``/``request``."""

    if not isinstance(node, ast.Attribute) or node.attr != "school":
        return False
    owner = node.value
    return (isinstance(owner, ast.Name) and owner.id == "membership") or (
        isinstance(owner, ast.Attribute) and owner.attr == "membership"
    )


def _hands_school_to_selector(node) -> bool:
    """Whether this call is ``selector(membership.school, ...)`` for a selector outside the engine."""

    if not isinstance(node, ast.Call) or not isinstance(node.func, ast.Name):
        return False
    if node.func.id not in SCHOOL_WIDE_SELECTORS:
        return False
    arguments = [*node.args, *(keyword.value for keyword in node.keywords)]
    return any(_is_membership_school(argument) for argument in arguments)


def _loaded_names(node):
    return {
        inner.id
        for inner in ast.walk(node)
        if isinstance(inner, ast.Name) and isinstance(inner.ctx, ast.Load)
    }


def _bindings(function):
    """``(names, value)`` for every assignment in the function's own body."""

    for node in _own_nodes(function):
        if isinstance(node, ast.Assign):
            yield [target.id for target in node.targets if isinstance(target, ast.Name)], node.value
        elif isinstance(node, ast.AnnAssign | ast.AugAssign | ast.NamedExpr):
            if isinstance(node.target, ast.Name) and node.value is not None:
                yield [node.target.id], node.value


def _reaches(read, function, helpers) -> bool:
    """Whether the queryset ``read`` builds is handed to a scope helper.

    Four shapes count: the read sits inside the helper's call, the helper sits
    inside the read's own chain, the read is bound to a name (through any
    number of reassignments) that a helper call later loads, or a helper feeds
    a filter on that chain, the way ``get_scoped_enrollment_ids`` narrows a
    queryset through ``enrollment__in``.
    """

    helper_calls = [
        node
        for node in _own_nodes(function)
        if isinstance(node, ast.Call) and _called_name(node) in helpers
    ]
    if any(inner is read for call in helper_calls for inner in ast.walk(call)):
        return True
    if any(
        isinstance(inner, ast.Call) and _called_name(inner) in helpers for inner in ast.walk(read)
    ):
        return True
    bound = set()
    bindings = list(_bindings(function))
    grown = True
    while grown:
        grown = False
        for names, value in bindings:
            if any(inner is read for inner in ast.walk(value)) or _loaded_names(value) & bound:
                fresh = set(names) - bound
                bound |= fresh
                grown = grown or bool(fresh)
    handed = {name for call in helper_calls for name in _loaded_names(call)}
    if bound & handed:
        return True
    for call in _own_nodes(function):
        if not isinstance(call, ast.Call) or not isinstance(call.func, ast.Attribute):
            continue
        chain = call.func.value
        rooted = any(inner is read for inner in ast.walk(chain)) or _loaded_names(chain) & bound
        arguments = [*call.args, *(keyword.value for keyword in call.keywords)]
        if rooted and any(
            isinstance(inner, ast.Call) and _called_name(inner) in helpers
            for argument in arguments
            for inner in ast.walk(argument)
        ):
            return True
    return False


def _unscoped():
    unscoped = {}
    for layer in AUDITED:
        for path in sorted((SCHOOLS_ROOT / layer).rglob("*.py")):
            tree = ast.parse(path.read_text(encoding="utf-8"))
            # A module-level helper that narrows lends its decision to its
            # callers, the way `_get_staff_target` does for the staff card.
            local = {name for name, called in _functions(path).items() if called & SCOPE_HELPERS}
            helpers = SCOPE_HELPERS | local
            plain = set()
            for qualname, function in _qualified_functions(tree):
                reads = [
                    node
                    for node in _own_nodes(function)
                    if _filters_by_school(node) or _hands_school_to_selector(node)
                ]
                if any(not _reaches(read, function, helpers) for read in reads):
                    plain.add(qualname)
            if plain:
                key = path.relative_to(SCHOOLS_ROOT).as_posix()
                unscoped[key] = plain
    return unscoped


def test_every_school_wide_read_is_written_down():
    """A new one fails here until somebody says why it may stay school-wide."""

    allowed = {name: set(reasons) for name, reasons in SCHOOL_WIDE_BY_DESIGN.items()}
    assert _unscoped() == allowed


def test_the_list_names_no_view_that_started_narrowing():
    """A stale entry is a licence nobody uses, so it goes."""

    found = _unscoped()
    for module, functions in SCHOOL_WIDE_BY_DESIGN.items():
        assert module in found, f"{module} now narrows every read, drop the entry"
        assert set(functions) <= found[module], (
            f"{module} lists {sorted(set(functions) - found[module])}, "
            "which no longer reads school-wide"
        )


def test_every_exception_carries_a_reason():
    for module, functions in SCHOOL_WIDE_BY_DESIGN.items():
        for function, reason in functions.items():
            assert reason.strip(), f"{module}.{function} has no reason"


def test_a_function_narrowing_one_read_does_not_vouch_for_another():
    """The shape QA-85 had: one queryset scoped, its neighbour read school-wide."""

    tree = ast.parse(
        "def options(membership):\n"
        "    people = apply_staff_scope(Staff.objects.filter(school=membership.school), membership)\n"
        "    cars = Vehicle.objects.filter(school=membership.school)\n"
        "    return people, cars\n"
    )
    [(_, function)] = _qualified_functions(tree)
    reads = [node for node in _own_nodes(function) if _filters_by_school(node)]
    assert [_reaches(read, function, SCOPE_HELPERS) for read in reads] == [True, False]


def test_a_read_bound_to_a_name_reaches_through_that_name():
    tree = ast.parse(
        "def rows(membership):\n"
        "    base = Lesson.objects.filter(school=membership.school)\n"
        "    wide = base.select_related('user')\n"
        "    return apply_branch_scope(wide, membership)\n"
    )
    [(_, function)] = _qualified_functions(tree)
    [read] = [node for node in _own_nodes(function) if _filters_by_school(node)]
    assert _reaches(read, function, SCOPE_HELPERS)


def test_handing_the_school_to_a_selector_outside_the_engine_is_a_read():
    [selector] = sorted(SCHOOL_WIDE_SELECTORS)[:1]
    tree = ast.parse(
        "class View:\n"
        "    def get(self, request):\n"
        f"        return {selector}(membership.school)\n"
    )
    [(qualname, function)] = _qualified_functions(tree)
    reads = [node for node in _own_nodes(function) if _hands_school_to_selector(node)]
    assert qualname == "View.get"
    assert len(reads) == 1
    assert not _reaches(reads[0], function, SCOPE_HELPERS)
