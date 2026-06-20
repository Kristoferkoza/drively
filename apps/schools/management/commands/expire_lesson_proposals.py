from django.core.management.base import BaseCommand

from apps.schools.services.lessons import expire_unconfirmed_lesson_proposals


class Command(BaseCommand):
    help = "Expires lesson proposals that were not confirmed 24 hours before start."

    def handle(self, *args, **options):
        expired_lessons = expire_unconfirmed_lesson_proposals()
        self.stdout.write(
            self.style.SUCCESS(
                f"Expired {len(expired_lessons)} lesson proposal(s)."
            )
        )
