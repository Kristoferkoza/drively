"""Database-level tenant scope for the request path (L26-SEC-07).

Filtering by school in the ORM is opt-in once per query, so a single forgotten
``.filter(school=...)`` leaks every school. Row level security turns that around:
the request path runs as ``drively_app``, a role with no way past the policies,
and Postgres drops rows outside the scope the request already proved.

Two session settings carry that scope, each written at the point where the
request proves what it is allowed to reach: ``app.current_school`` in
``resolve_active_membership``, ``app.current_user`` in
``get_user_course_enrollments``. Neither set means no rows - unscoped is empty,
not everything.

One read cannot work that way, because it is the read that proves the school:
the caller's own staff memberships. It runs outside the policies through
``scope_bootstrap`` below, which is the single exception and is named as one.

Session-local rather than transaction-local on purpose: the project runs in
autocommit, so a ``set_config(..., true)`` would be gone before the statement
that needs it. Connections are per-request (``CONN_MAX_AGE`` unset), and the
middleware clears both settings anyway.

Only HTTP requests enter the role. Migrations, management commands and the demo
seed stay the owner and keep reading every school, because retention has to
delete across all of them - a silent zero there would keep licence scans
forever, the exact opposite of the point.

That exemption is the hole this module's second half closes. Outside a request
there is no floor, so the models raise instead: code that reads a tenant-scoped
table from a command, a task or a script has to say ``global_scope()`` out loud.
Forgetting still fails - it just fails loudly, at the first query, rather than
quietly returning every school.

ponytail: SET ROLE is undone by RESET ROLE, so this stops a forgotten filter,
not an attacker who can already run arbitrary SQL. The backend has no ``raw()``,
``cursor()`` or ``.extra()`` at all, so that vector does not currently exist. If
one ever appears, connect as a dedicated login role instead of entering it.
"""

from contextlib import contextmanager
from contextvars import ContextVar

from django.db import connection, models

RESTRICTED_ROLE = "drively_app"
SCHOOL_SETTING = "app.current_school"
USER_SETTING = "app.current_user"

# ContextVar rather than threading.local: it is the one that survives async
# views and does not bleed between tasks sharing a thread.
_scope_declared: ContextVar[bool] = ContextVar("drively_scope_declared", default=False)
_in_restricted_role: ContextVar[bool] = ContextVar("drively_in_restricted_role", default=False)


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
