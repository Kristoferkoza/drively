"""Recording which version of a document was generated (L26-DOC-04)."""

import hashlib
import json
from datetime import date, datetime
from decimal import Decimal
from uuid import UUID

from ..models import GeneratedDocumentSnapshot


def _canonical(value):
    """Make a payload hashable without depending on dict ordering."""
    if isinstance(value, dict):
        return {key: _canonical(value[key]) for key in sorted(value)}
    if isinstance(value, list | tuple):
        return [_canonical(item) for item in value]
    if isinstance(value, datetime | date | UUID):
        return str(value)
    if isinstance(value, Decimal):
        return str(value)
    return value


def payload_hash(payload) -> str:
    encoded = json.dumps(_canonical(payload), ensure_ascii=False, sort_keys=True)
    return hashlib.sha256(encoded.encode("utf-8")).hexdigest()


def record_document_snapshot(enrollment, *, kind, payload, template_version="", user=None):
    """Record a generated version, but only when it differs from the last one.

    Recording every view would turn a page refresh into an audit event and bury
    the few real versions among hundreds of identical ones.
    """
    digest = payload_hash(payload)
    last = (
        GeneratedDocumentSnapshot.objects.filter(enrollment=enrollment, kind=kind)
        .order_by("-created_at", "-id")
        .first()
    )
    if last is not None and last.payload_hash == digest:
        return last

    return GeneratedDocumentSnapshot.objects.create(
        enrollment=enrollment,
        kind=kind,
        template_version=template_version or "",
        payload_hash=digest,
        created_by=user if user is not None and user.is_authenticated else None,
    )


def build_document_history(enrollment) -> dict:
    snapshots = GeneratedDocumentSnapshot.objects.filter(enrollment=enrollment).select_related(
        "created_by"
    )
    return {
        "entries": [
            {
                "uuid": snapshot.uuid,
                "kind": snapshot.kind,
                "templateVersion": snapshot.template_version,
                # Short form: enough to compare two generations by eye, and the
                # full digest is in the database if anyone needs to prove it.
                "payloadHash": snapshot.payload_hash[:12],
                "createdAt": snapshot.created_at,
                "createdByName": (
                    f"{snapshot.created_by.first_name} {snapshot.created_by.last_name}".strip()
                    or snapshot.created_by.email
                    if snapshot.created_by
                    else ""
                ),
            }
            for snapshot in snapshots
        ]
    }
