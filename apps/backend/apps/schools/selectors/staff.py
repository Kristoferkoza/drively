"""Staff panel filtering helpers."""

from django.db.models import Case, IntegerField, Prefetch, Q, Value, When

from apps.common.search import filter_by_words

from ..capabilities import has_capability
from ..models import (
    DrivingLessonStatus,
    InstructorAvailabilitySlot,
    SchoolStaffDataScope,
    SchoolStaffJoinRequest,
    SchoolStaffJoinRequestStatus,
    SchoolStaffMembership,
    SchoolStaffMembershipStatus,
)
from ..permissions import normalize_work_permissions
from .lessons import apply_instructor_lesson_scope, get_driving_lesson_queryset
from .object_scope import instructor_within_branch_scope
from .staff_counts import active_students, with_active_students_count
from .students import apply_student_scope

# What the roster's access filter accepts: the stored scope is the only short,
# true answer the roster has about a person, and an unrecognised value means
# "no filter" rather than "zero results".
STAFF_SCOPE_VALUES = frozenset(SchoolStaffDataScope.values)


def get_staff_member_status(value):
    """The set of membership statuses the "status" query param resolves to.

    A set, because the "Nieaktywni" filter groups a suspension and an ended membership, which the list names apart.
    """
    if value in {"active", "ACTIVE"}:
        return {SchoolStaffMembershipStatus.ACTIVE}
    if value in {"inactive", "blocked", "INACTIVE", "BLOCKED"}:
        return {SchoolStaffMembershipStatus.SUSPENDED, SchoolStaffMembershipStatus.REVOKED}
    return None


def has_full_staff_access(permissions):
    normalized_permissions = normalize_work_permissions(permissions)
    return all(normalized_permissions.values())


def matches_staff_scope(membership, scope):
    """Whether ``membership``'s stored data scope equals ``scope``.

    Anything outside ``STAFF_SCOPE_VALUES`` never matches, which the caller reads as "no filter".
    """
    return membership.data_scope == scope


def get_membership_audit_entries(membership):
    """The accountability trail for one staff membership.

    The actor is preloaded because every entry names who acted, so the list would run one query per row.
    """
    return membership.audit_log.select_related("actor")


def apply_staff_scope(queryset, membership):
    """Narrow an already school-scoped staff queryset to ``membership``.

    Least privilege: running the school means seeing the team and teaching in it does not, so an instructor without office standing reaches their own row and a branch-scoped member their branch's team.
    """
    if membership is None:
        return queryset.none()

    scope = getattr(membership, "data_scope", SchoolStaffDataScope.OWN)
    if scope == SchoolStaffDataScope.SCHOOL:
        return queryset

    reach = Q(pk=membership.pk)
    if scope == SchoolStaffDataScope.BRANCHES:
        branch_ids = list(membership.branches.values_list("id", flat=True))
        if branch_ids:
            reach |= Q(branches__in=branch_ids)

    return queryset.filter(reach).distinct()


def get_staff_target_queryset(membership, *, for_update=False):
    """The memberships a staff-card action may be about, inside the caller's reach.

    A subquery, because the scope helper de-duplicates and PostgreSQL refuses ``FOR UPDATE`` on ``DISTINCT``.
    """

    reachable = apply_staff_scope(
        SchoolStaffMembership.objects.filter(school=membership.school),
        membership,
    ).values("pk")
    queryset = SchoolStaffMembership.objects.filter(pk__in=reachable).select_related("user")
    if for_update:
        queryset = queryset.select_for_update(of=("self",))
    return queryset


def get_school_staff_roster(membership):
    """The roster as the caller may see it, by surname."""

    return apply_staff_scope(
        SchoolStaffMembership.objects.filter(school=membership.school)
        .select_related("user", "school")
        .order_by("user__last_name", "user__first_name", "user__email"),
        membership,
    )


def _order_staff_list(queryset, sort_by):
    if sort_by == "name-desc":
        return queryset.order_by("-user__last_name", "-user__first_name", "-user__email")
    if sort_by == "newest":
        return queryset.order_by("-created_at")
    if sort_by == "scope":
        # Widest reach first, which is the order a school owner scans the roster in:
        # who speaks for the whole school, who for a branch, who only for themselves.
        scope_rank = Case(
            When(data_scope=SchoolStaffDataScope.SCHOOL, then=Value(0)),
            When(data_scope=SchoolStaffDataScope.BRANCHES, then=Value(1)),
            When(data_scope=SchoolStaffDataScope.OWN, then=Value(2)),
            default=Value(3),
            output_field=IntegerField(),
        )
        return queryset.order_by(scope_rank, "user__last_name", "user__first_name", "user__email")
    return queryset


def get_staff_list_page(membership, query):
    """One page of the roster as the list's filters and sort ask for it, with the total before paging."""
    staff_memberships = get_school_staff_roster(membership)

    # Who was assigned to the branch, not who can reach it: a school-wide
    # membership reaches every branch and would staff them all. Same
    # reading as the staff count `get_school_branches` annotates.
    branch_uuid = query.get("branch")
    if branch_uuid is not None:
        staff_memberships = staff_memberships.filter(
            data_scope=SchoolStaffDataScope.BRANCHES,
            branches__uuid=branch_uuid,
        )

    staff_memberships = filter_by_words(
        staff_memberships,
        query.get("search"),
        ("user__first_name", "user__last_name", "user__email"),
    )

    scope = query.get("scope")
    if scope in STAFF_SCOPE_VALUES:
        staff_memberships = staff_memberships.filter(data_scope=scope)

    staff_status = get_staff_member_status(query.get("status") or "")
    if staff_status is not None:
        staff_memberships = staff_memberships.filter(status__in=staff_status)

    staff_memberships = _order_staff_list(staff_memberships, query.get("sortBy"))
    offset, limit = query["offset"], query["limit"]

    access = query.get("access")
    if access in {"full", "limited"}:
        # Full access is every key of the JSON map once a manage key implies its
        # view key, a closure only `normalize_work_permissions` applies.
        matching = [
            item
            for item in staff_memberships
            if has_full_staff_access(item.permissions or {}) == (access == "full")
        ]
        return matching[offset : offset + limit], len(matching)

    return list(staff_memberships[offset : offset + limit]), staff_memberships.count()


def get_staff_detail_queryset(membership, now):
    """One staff card: the person, their branches, their week and their history.

    Two prefetches over the same relation because the card shows what is coming separately from what already happened, and one ordering cannot serve both.
    """
    # The card's lessons are the reader's own lesson list narrowed to this member, never wider.
    lessons = (
        apply_instructor_lesson_scope(get_driving_lesson_queryset(), membership)
        if has_capability(membership, "lessons:view")
        else get_driving_lesson_queryset().none()
    )
    return (
        apply_staff_scope(
            SchoolStaffMembership.objects.filter(school=membership.school),
            membership,
        )
        .select_related("user", "school")
        .prefetch_related(
            "branches",
            Prefetch(
                "availability_slots",
                queryset=InstructorAvailabilitySlot.objects.order_by(
                    "date",
                    "weekday",
                    "starts_at",
                ),
                to_attr="prefetched_availability_slots",
            ),
            Prefetch(
                "driving_lessons",
                queryset=lessons.filter(
                    status=DrivingLessonStatus.SCHEDULED, starts_at__gte=now
                ).order_by("starts_at", "id"),
                to_attr="prefetched_upcoming_staff_lessons",
            ),
            Prefetch(
                "driving_lessons",
                queryset=lessons.exclude(status=DrivingLessonStatus.SCHEDULED).order_by(
                    "-starts_at", "-id"
                ),
                to_attr="prefetched_staff_lesson_history",
            ),
        )
    )


def get_staff_card_students(reader, staff_member):
    """The member's active students as the reader's own student list would show them."""
    if not has_capability(reader, "students:view"):
        return active_students(staff_member).none()
    return apply_student_scope(active_students(staff_member), reader)


def count_pending_staff_join_requests(school):
    """How many people are waiting for somebody to let them onto the staff."""

    return SchoolStaffJoinRequest.objects.filter(
        school=school,
        status=SchoolStaffJoinRequestStatus.PENDING,
    ).count()


def get_active_school_memberships(school):
    """The people currently on one school's staff, with their names joined.

    Active only, because a removed colleague is not somebody a calendar may still be filed under.
    """

    return SchoolStaffMembership.objects.select_related("user").filter(
        school=school, status=SchoolStaffMembershipStatus.ACTIVE
    )


def get_school_teaching_instructors(school):
    """The active staff who actually drive with learners, by the permission that says so.

    The stored permission rather than a role, because teaching is granted per person, and
    active only, because a suspended instructor takes no learner and holds no calendar.
    """

    return (
        get_active_school_memberships(school)
        .filter(permissions__canTeachLessons=True)
        .order_by("user__last_name", "user__first_name", "user__email")
    )


def get_assignable_instructors(membership, category: str | None = None):
    """Active staff who can teach the category, within the caller's branch reach."""

    # ponytail: two branch lookups per instructor for a branch-scoped caller, a queryset twin of the ladder if rosters grow large.
    return [
        instructor
        for instructor in with_active_students_count(
            get_school_teaching_instructors(membership.school)
        )
        if (not category or category in (instructor.categories or []))
        and instructor_within_branch_scope(membership, instructor)
    ]


def get_pending_school_join_requests(school):
    """Who asked to join this school and is still waiting, longest wait last.

    A join request is made by somebody with no membership, so the school it names is the only scope there is.
    """

    return (
        SchoolStaffJoinRequest.objects.filter(
            school=school,
            status=SchoolStaffJoinRequestStatus.PENDING,
        )
        .select_related("user")
        .order_by("-requested_at")
    )


def lock_pending_join_request(school):
    """The waiting requests a decision may claim, locked so two clicks settle in order."""

    return (
        SchoolStaffJoinRequest.objects.select_for_update()
        .select_related("school", "user")
        .filter(school=school, status=SchoolStaffJoinRequestStatus.PENDING)
    )
