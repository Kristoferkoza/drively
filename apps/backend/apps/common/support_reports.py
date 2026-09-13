"""Filing a problem report, apart from the endpoint that receives it."""

import logging

from apps.common.brand import EVENTS_LOGGER

from .models import SupportReport
from .observability import log_event

logger = logging.getLogger(EVENTS_LOGGER)


def create_support_report(*, user, data: dict) -> SupportReport:
    reporter = user if user.is_authenticated else None
    report = SupportReport.objects.create(
        surface=data["surface"],
        subject=data["subject"],
        message=data["message"],
        reporter=reporter,
        contact_email=data.get("contactEmail", ""),
        app_version=data.get("appVersion", ""),
        route=data.get("route", ""),
        correlation_id=data.get("correlationId", ""),
    )
    log_event(
        logger,
        "support.report_created",
        report_uuid=str(report.uuid),
        surface=report.surface,
        authenticated=reporter is not None,
    )
    return report
