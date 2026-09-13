"""Database-level tenant scope for the request path.

The request path runs as ``drively_app``, which cannot get past the policies, and the scope it proved travels in two session-local settings, the project running in autocommit; unset means no rows, and code outside a request says ``global_scope()`` out loud rather than getting everything by forgetting.
"""

# ponytail: SET ROLE is undone by RESET ROLE, so this stops a forgotten filter
# and not somebody who can already run SQL; connect as a dedicated login role if
# ``raw()`` or ``cursor()`` ever appears.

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

    Clearing matters although connections are per-request today: the day one is reused, an inherited school is a leak rather than an error.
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

    The declaration is the point: it turns a global read from something you get by forgetting into something you ask for.
    """
    token = _scope_declared.set(True)
    try:
        yield
    finally:
        _scope_declared.reset(token)


@contextmanager
def scope_bootstrap():
    """Run the read that establishes the scope, outside the policies it feeds.

    The membership lookup is how the school scope gets proved, so under a policy it would find nothing; it reads one table by the caller's own account, and whatever it opens is consumed inside the block, a queryset evaluated one line later being evaluated back inside the role.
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

    A named category rather than an ad-hoc exception: the school published the row itself, so a policy here turns a correct answer into a quietly wrong one, and the call sites are pinned by ``tests/schools/test_scope_escape_call_sites.py``.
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

    ``global_scope`` cannot lift the PostgreSQL role, and an operator report is the only thing that needs it: the third of three named ways past the policies, all pinned by ``tests/schools/test_scope_escape_call_sites.py``.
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

    Outside a request there is no floor at all, so the answer is an exception rather than an empty result. ponytail: this guards reads, and ``instance.save()`` slips past through ``_base_manager``, which is what keeps cascading deletes working.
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

    Last in ``MIDDLEWARE`` so the role is held for the view alone, and only ``/api/`` enters it, the admin reading across schools by design; the in-process declaration covers every request, answering whether anything is accountable for the query rather than which school.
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
