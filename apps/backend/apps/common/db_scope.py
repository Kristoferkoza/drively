"""Database-level tenant scope for the request path.

An ORM filter is opt-in once per query, so one forgotten ``.filter(school=...)``
leaks every school. Row level security inverts that: the request path runs as
``drively_app``, which cannot get past the policies, and Postgres drops
everything outside the scope the request already proved. That scope travels in
two session settings, written where the request proves what it may reach:
``app.current_school`` in ``resolve_active_membership``, ``app.current_user`` in
``get_user_course_enrollments``. Unset means no rows, never all of them.

Session-local rather than transaction-local, because the project runs in
autocommit and a transaction-scoped setting would be gone before the statement
that needs it. Connections are per-request and the middleware clears both.

Only HTTP requests enter the role. Migrations, commands and the seed stay the
owner, since retention has to delete across every school. Outside a request the
models raise instead, so such code has to say ``global_scope()`` out loud and a
mistake fails at the first query rather than returning everything.

ponytail: SET ROLE is undone by RESET ROLE, so this stops a forgotten filter,
not somebody who can already run arbitrary SQL. The backend has no ``raw()``,
``cursor()`` or ``.extra()``; if one appears, connect as a dedicated login role
instead of entering this one.
"""

from contextlib import contextmanager
from contextvars import ContextVar

from django.db import connection, models

# Spelled out rather than derived from the brand: every row level security
# policy in the database names it, so renaming it here without a migration would
# drop the request path back to a role the policies do not know.
RESTRICTED_ROLE = "drively_app"
SCHOOL_SETTING = "app.current_school"
USER_SETTING = "app.current_user"

# ContextVar rather than threading.local: it is the one that survives async
# views and does not bleed between tasks sharing a thread.
_scope_declared: ContextVar[bool] = ContextVar("scope_declared", default=False)
_in_restricted_role: ContextVar[bool] = ContextVar("in_restricted_role", default=False)


def _row_level_security_available() -> bool:
    # The fast test lane is SQLite, which has neither roles nor policies.
    return connection.vendor == "postgresql"


def _write_setting(cursor, name: str, value) -> None:
    # An empty string reads back as "unset" through the policy's NULLIF guard.
    cursor.execute(
        "SELECT set_config(%s, %s, false)",
        [name, "" if value is None else str(value)],
    )


def enter_restricted_role() -> None:
    """Drop to the role the policies apply to, and start with no scope at all.

    Clearing matters even though connections are currently per-request: the day
    one is reused, an inherited school would be a cross-tenant leak rather than
    an error.
    """
    if not _row_level_security_available():
        return
    with connection.cursor() as cursor:
        cursor.execute(f'SET ROLE "{RESTRICTED_ROLE}"')
        _write_setting(cursor, SCHOOL_SETTING, None)
        _write_setting(cursor, USER_SETTING, None)
    _in_restricted_role.set(True)


def leave_restricted_role() -> None:
    """Return to the owner and forget the scope."""
    _in_restricted_role.set(False)
    if not _row_level_security_available() or connection.connection is None:
        return
    with connection.cursor() as cursor:
        cursor.execute("RESET ROLE")
        _write_setting(cursor, SCHOOL_SETTING, None)
        _write_setting(cursor, USER_SETTING, None)


def set_current_school(school_id) -> None:
    """Called once a membership in this school has been verified."""
    if not _row_level_security_available():
        return
    with connection.cursor() as cursor:
        _write_setting(cursor, SCHOOL_SETTING, school_id)


def set_current_user(user_id) -> None:
    """Called once a request has established it is acting for its own account."""
    if not _row_level_security_available():
        return
    with connection.cursor() as cursor:
        _write_setting(cursor, USER_SETTING, user_id)


class TenantScopeMissing(RuntimeError):
    """A tenant-scoped table was queried with nothing saying what may be read."""


@contextmanager
def global_scope():
    """Declare that this block reads across every school, on purpose.

    Retention, the demo seed and anything else that legitimately works on the
    whole database says so here. The declaration is the point: it turns a global
    read from something you get by forgetting into something you ask for.
    """
    token = _scope_declared.set(True)
    try:
        yield
    finally:
        _scope_declared.reset(token)


@contextmanager
def scope_bootstrap():
    """Run the read that establishes the scope, outside the policies it feeds.

    Every policy answers "is this row inside the scope this request proved".
    One read cannot: the lookup of the caller's own staff memberships, because
    that lookup is *how* the school scope gets proved. Under a policy on
    ``schools_schoolstaffmembership`` it would find nothing, and nobody would
    ever enter a school panel again.

    So it runs as the owner for the length of the query, and the role goes back
    afterwards. Owner's ruling of 2026-08-11: one narrow, explicitly named path
    outside the policies, rather than policies on the two bootstrap tables keyed
    on ``app.current_user``, which would leave the school scope resolved by two
    queries instead of one.

    Two properties keep the exception honest. The block reads one table, by the
    caller's own account and nothing else, and the queryset it opens has to be
    consumed inside it: ``get_active_staff_memberships`` returns a list for
    exactly that reason, because a queryset evaluated one line later would be
    evaluated back inside the role.
    """
    if not _row_level_security_available() or not _in_restricted_role.get():
        yield
        return
    with connection.cursor() as cursor:
        cursor.execute("RESET ROLE")
    try:
        yield
    finally:
        with connection.cursor() as cursor:
            cursor.execute(f'SET ROLE "{RESTRICTED_ROLE}"')


@contextmanager
def public_scope():
    """Read data the school publishes on purpose, outside the policies.

    The floor answers one question: may this request see rows belonging to
    another school. For most tables the answer is no, and the policy is the
    whole point. A small category of reads is different: the school published
    the data itself, so the row is not a leak, it is the product.

    Two of them exist today and both sit in the buying path, where a policy
    turns a correct answer into a quietly wrong one rather than an error:

    - the seat counter behind "N places left". It counts other schools'
      enrollments by definition, and under a policy it counts zero, so the
      catalogue shows every seat free and checkout stops enforcing capacity;
    - the instructor picker in checkout, which lists the staff teaching at the
      school being bought from, read before the buyer has any membership or
      enrollment to prove.

    Owner's ruling of 2026-08-18: this is a named category, not a second ad-hoc
    exception. The difference shows at the third such read, which now has
    somewhere to go instead of becoming exception number three. It supersedes
    the "exactly one exception" wording of the 2026-08-11 ruling: one technical
    bootstrap path, one named category.

    The same two properties keep it honest as ``scope_bootstrap``. The block
    reads published data and nothing else, and whatever it opens has to be
    consumed inside it, because a queryset evaluated one line later is evaluated
    back inside the role. ``tests/schools/test_scope_escape_call_sites.py``
    pins the list of places allowed to say this, so a third one is a decision
    rather than a habit.
    """
    if not _row_level_security_available() or not _in_restricted_role.get():
        yield
        return
    with connection.cursor() as cursor:
        cursor.execute("RESET ROLE")
    try:
        yield
    finally:
        with connection.cursor() as cursor:
            cursor.execute(f'SET ROLE "{RESTRICTED_ROLE}"')


@contextmanager
def operator_scope():
    """Read across every school as the platform operator, not as a tenant.

    ``global_scope`` says the same thing to the Python half of this module,
    but it cannot say it to PostgreSQL: the middleware opens it for every
    request, so lifting the role there would mean no floor at all. An operator
    report needs the role lifted and nothing else does, so it gets its own name.

    Two callers today. The internal leakage report measures how much business
    schools take to their own channel: aggregate-only, staff-only (``IsAdminUser``
    on the view) and platform-wide by definition, so a floor scoping it to one
    school would protect nobody, it would return zeros and read as "no leakage",
    the worst way for that report to fail (L26-SEC-09). The content-moderation
    queue (QA-STORE-005) reads a reported chat message across whichever school it
    belongs to: the moderator resolving it is Drively staff with no school
    membership at all, so a policy scoped to one would silently show "content
    deleted" for every chat report instead of the message a moderator needs to
    read.

    Third of three named ways past the policies, and the list is meant to stay
    that short: bootstrap, published data, operator. All three are pinned by
    ``tests/schools/test_scope_escape_call_sites.py``.
    """
    if not _row_level_security_available() or not _in_restricted_role.get():
        yield
        return
    with connection.cursor() as cursor:
        cursor.execute("RESET ROLE")
    try:
        yield
    finally:
        with connection.cursor() as cursor:
            cursor.execute(f'SET ROLE "{RESTRICTED_ROLE}"')


class TenantScopedManager(models.Manager):
    """Refuses to build a queryset when nothing has established a scope.

    Inside a request the floor is row level security, so the scope is whatever
    the request proved and this manager only checks that a request is what we
    are in. Outside one there is no floor at all, which is why the answer is an
    exception rather than an empty result - a command that silently reads every
    school looks exactly like a command that works.

    ponytail: guards reads, which is where leaking happens. ``instance.save()``
    goes through ``_base_manager`` and slips past - deliberately, because the
    same property keeps cascading deletes working. Move to a base-manager
    subclass if a write path ever needs the same guarantee.
    """

    def get_queryset(self):
        if not _scope_declared.get():
            raise TenantScopeMissing(
                f"{self.model.__name__} is tenant-scoped and was queried outside a "
                "request. Wrap the code in apps.common.db_scope.global_scope() if it "
                "really must read every school."
            )
        return super().get_queryset()


class RowLevelSecurityMiddleware:
    """Enter the restricted role for API requests, leave it afterwards.

    Placed last in ``MIDDLEWARE`` so the role is held for the view and nothing
    else. Only ``/api/`` drops into the restricted role; the admin stays the
    owner and reads across schools by design.

    The in-process declaration covers every request, admin included, because it
    answers a different question: not *which* school, but *is anything at all
    accountable for this query*. In a request something always is.
    """

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        with global_scope():
            # path_info, not path: the URLconf matches on it too, so a deployment
            # mounted under a script prefix still lines up.
            if not request.path_info.startswith("/api/"):
                return self.get_response(request)

            enter_restricted_role()
            try:
                return self.get_response(request)
            finally:
                leave_restricted_role()
