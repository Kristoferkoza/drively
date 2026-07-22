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

Session-local rather than transaction-local on purpose: the project runs in
autocommit, so a ``set_config(..., true)`` would be gone before the statement
that needs it. Connections are per-request (``CONN_MAX_AGE`` unset), and the
middleware clears both settings anyway.

Only HTTP requests enter the role. Migrations, management commands and the demo
seed stay the owner and keep reading every school, because retention has to
delete across all of them - a silent zero there would keep licence scans
forever, the exact opposite of the point.

ponytail: SET ROLE is undone by RESET ROLE, so this stops a forgotten filter,
not an attacker who can already run arbitrary SQL. The backend has no ``raw()``,
``cursor()`` or ``.extra()`` at all, so that vector does not currently exist. If
one ever appears, connect as a dedicated login role instead of entering it.
"""

from django.db import connection

RESTRICTED_ROLE = "drively_app"
SCHOOL_SETTING = "app.current_school"
USER_SETTING = "app.current_user"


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


def leave_restricted_role() -> None:
    """Return to the owner and forget the scope."""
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


class RowLevelSecurityMiddleware:
    """Enter the restricted role for API requests, leave it afterwards.

    Placed last in ``MIDDLEWARE`` so the role is held for the view and nothing
    else. The admin lives outside ``/api/`` and stays unrestricted: it is a
    superuser tool that reads across schools by design.
    """

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        # path_info, not path: the URLconf matches on it too, so a deployment
        # mounted under a script prefix still lines up.
        if not request.path_info.startswith("/api/"):
            return self.get_response(request)

        enter_restricted_role()
        try:
            return self.get_response(request)
        finally:
            leave_restricted_role()
