from django.core.management.base import BaseCommand

from apps.common.demo_seed.runner import print_demo_seed_summary, seed_demo_data


class Command(BaseCommand):
    help = (
        "Seed local demo users and theory exam progress. "
        "Intended for development only."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "--skip-questions",
            action="store_true",
            help="Do not run seed_theory_questions before creating demo data.",
        )
        parser.add_argument(
            "--with-admin",
            action="store_true",
            help=(
                "Create a local demo admin user: "
                "admin@drively.local / StrongPass123!."
            ),
        )
        parser.add_argument(
            "--skip-offers",
            action="store_true",
            help="Do not run seed_school_course_offers before creating workflow data.",
        )

    def handle(self, *args, **options):
        seed_demo_data(
            skip_questions=options["skip_questions"],
            skip_offers=options["skip_offers"],
            with_admin=options["with_admin"],
        )
        print_demo_seed_summary(self, with_admin=options["with_admin"])
