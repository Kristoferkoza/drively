from django.core.management.base import BaseCommand

from apps.schools.services.lesson_reminders import generate_lesson_reminders


class Command(BaseCommand):
    """Create reminders for upcoming driving lessons (L26-KOM-01).

    Safe to run on a short schedule: the generator is idempotent, so a lesson
    produces one reminder no matter how often this runs.
    """

    help = "Tworzy przypomnienia o nadchodzących jazdach."

    def handle(self, *args, **options):
        counts = generate_lesson_reminders()
        self.stdout.write(
            self.style.SUCCESS(
                "Utworzone przypomnienia: {created}, pominięte: {skipped}.".format(**counts)
            )
        )
