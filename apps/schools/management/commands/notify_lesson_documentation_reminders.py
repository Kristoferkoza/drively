from django.core.management.base import BaseCommand

from apps.schools.services.lesson_documentation_reminders import (
    notify_lesson_documentation_reminders,
)


class Command(BaseCommand):
    help = "Send reminders/escalations for outstanding lesson documentation entries."

    def handle(self, *args, **options):
        sent_count = notify_lesson_documentation_reminders()
        self.stdout.write(
            self.style.SUCCESS(f"Created {sent_count} lesson documentation reminder(s).")
        )
