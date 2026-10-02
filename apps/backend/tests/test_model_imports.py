"""Models are imported from their package root, so moving a model between files touches no caller."""

import ast
import re
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parents[1]
SUBMODULE = re.compile(r"^apps\.(\w+)\.models\.\w+")

KEPT = {
    # The copy-paste baseline fingerprints the import block above this line as a known clone of
    # the payment webhooks, whole lines included, so rewriting it reports that clone as new.
    ("apps/users/api/email_events.py", "apps.users.models.email_events"),
}


def _python_files(root):
    for scanned in (root / "apps", root / "tests"):
        for path in sorted(scanned.rglob("*.py")):
            if "migrations" not in path.relative_to(root).parts:
                yield path


def _models_package_reached(own_package, node):
    """The models package an import names through one of its files, or None for anything else."""

    if node.level == 0:
        match = SUBMODULE.match(node.module or "")
        return f"apps.{match.group(1)}.models" if match else None
    if not (node.module or "").startswith("models."):
        return None
    parts = own_package.split(".")
    return ".".join([*parts[: len(parts) - (node.level - 1)], "models"])


def _submodule_imports(root):
    offenders = set()
    for path in _python_files(root):
        relative = path.relative_to(root)
        own_package = ".".join(relative.with_suffix("").parts[:-1])
        for node in ast.walk(ast.parse(path.read_text(encoding="utf-8"))):
            if not isinstance(node, ast.ImportFrom):
                continue
            package = _models_package_reached(own_package, node)
            # The package's own files import each other; only callers go through the root.
            if package and not (own_package == package or own_package.startswith(f"{package}.")):
                offenders.add((relative.as_posix(), "." * node.level + node.module))
    return offenders


def test_no_caller_imports_a_file_inside_a_models_package():
    assert _submodule_imports(BACKEND_ROOT) - KEPT == set()


def test_every_kept_import_is_still_there():
    assert _submodule_imports(BACKEND_ROOT) >= KEPT


def test_both_spellings_are_reported_and_the_package_itself_is_not(tmp_path):
    for relative, source in (
        ("apps/schools/api/views.py", "from apps.schools.models.choices import A\n"),
        ("apps/schools/selectors.py", "from .models.choices import A\n"),
        ("tests/schools/test_views.py", "from apps.schools.models import A\n"),
        (
            "apps/schools/models/staff.py",
            "from .choices import A\nfrom ..models.choices import B\n",
        ),
    ):
        path = tmp_path / relative
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(source, encoding="utf-8")

    assert _submodule_imports(tmp_path) == {
        ("apps/schools/api/views.py", "apps.schools.models.choices"),
        ("apps/schools/selectors.py", ".models.choices"),
    }
