from django.core.management.base import BaseCommand

from apps.schools.services.review_reminders import notify_course_review_reminders


class Command(BaseCommand):
    help = "Send the single review reminder for courses closed a few days ago."

    def handle(self, *args, **options):
        sent_count = notify_course_review_reminders()
        self.stdout.write(self.style.SUCCESS(f"Created {sent_count} review reminder(s)."))
