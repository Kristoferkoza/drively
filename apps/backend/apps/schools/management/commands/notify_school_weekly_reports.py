from django.core.management.base import BaseCommand

from apps.schools.services.weekly_analytics_report import notify_school_weekly_reports


class Command(BaseCommand):
    help = "Send this week's school report to every membership that speaks for a school."

    def handle(self, *args, **options):
        sent_count = notify_school_weekly_reports()
        self.stdout.write(self.style.SUCCESS(f"Created {sent_count} weekly school report(s)."))
