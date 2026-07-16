import io

import pytest
from django.core.management import call_command


@pytest.mark.django_db
def test_makemigrations_check_dry_run_reports_no_pending_changes():
    """Guards against model/migration drift (equivalent to
    `manage.py makemigrations --check --dry-run`), run through pytest so it
    stays inside the sanctioned backend-worktree-check wrapper."""
    out = io.StringIO()
    err = io.StringIO()

    try:
        call_command(
            "makemigrations",
            "--check",
            "--dry-run",
            stdout=out,
            stderr=err,
        )
    except SystemExit as exc:
        if exc.code:
            pytest.fail(
                "makemigrations detected model changes missing a migration:\n"
                f"{out.getvalue()}{err.getvalue()}",
                pytrace=False,
            )
