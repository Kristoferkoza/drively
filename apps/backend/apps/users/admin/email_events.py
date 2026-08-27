from django.contrib import admin

from ..models import EmailProviderEvent, EmailSuppression


@admin.register(EmailProviderEvent)
class EmailProviderEventAdmin(admin.ModelAdmin):
    """A raw provider log, read for audit ("why is this address blocked,
    since when"), never hand-edited: rewriting what a webhook actually said
    would falsify the one record `EmailSuppression.last_event` points back to.
    """

    list_display = (
        "provider",
        "provider_event_id",
        "event_type",
        "recipient",
        "provider_message_id",
        "received_at",
    )
    list_filter = ("provider", "event_type", "received_at")
    search_fields = ("provider_event_id", "recipient", "provider_message_id")
    readonly_fields = (
        "uuid",
        "provider",
        "provider_event_id",
        "event_type",
        "recipient",
        "provider_message_id",
        "bounce_type",
        "bounce_subtype",
        "payload",
        "received_at",
    )

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False


@admin.register(EmailSuppression)
class EmailSuppressionAdmin(admin.ModelAdmin):
    """Support's registry for "why isn't this student getting reminders".

    `released_at` is editable here on purpose: besides Resend's own
    `suppression.removed` webhook, this is the only way to lift a suppression
    in this MVP (no self-service unblock, see the QA-MAIL-011 spec).
    """

    list_display = ("email", "reason", "source", "suppressed_at", "released_at")
    list_filter = ("reason", "source")
    search_fields = ("email", "notes")
    readonly_fields = ("uuid", "created_at", "updated_at", "last_event")
