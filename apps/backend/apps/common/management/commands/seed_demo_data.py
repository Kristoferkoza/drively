import os

from django.core.management.base import BaseCommand

from apps.common.demo_seed.background.constants import (
    BACKGROUND_INSTRUCTOR_COUNT_ENV,
    BACKGROUND_STUDENT_COUNT_ENV,
    assert_background_roster_fits_names,
)
from apps.common.demo_seed.constants import ADMIN_USER_EMAIL
from apps.common.demo_seed.presentation import (
    DEFAULT_PRESENTATION_PROFILE,
    PRESENTATION_PROFILES,
    get_presentation_profile,
)
from apps.common.demo_seed.reset import reset_demo_school_data, write_demo_school_reset_summary
from apps.common.demo_seed.runner import print_demo_seed_summary, seed_demo_data
from apps.common.demo_seed.schools import DEMO_MANAGED_SCHOOL_SLUG


class Command(BaseCommand):
    help = (
        "Seed local demo users and demo progress based on imported theory questions. "
        "Real-only by default: does not attach synthetic enrollments, staff, lessons, "
        "documents, payments or exams to real schools (AUTOWERA, OSK Bulwar). Pass "
        "--with-synthetic-school-data to opt into the full synthetic school workflow, "
        "and --demo-school <slug> to choose which real school it enriches. "
        "Intended for development only."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "--with-admin",
            action="store_true",
            help=(f"Create a local demo admin user: {ADMIN_USER_EMAIL} / StrongPass123!."),
        )
        parser.add_argument(
            "--skip-offers",
            action="store_true",
            help="Do not run seed_school_course_offers before creating workflow data.",
        )
        parser.add_argument(
            "--with-synthetic-school-data",
            action="store_true",
            help=(
                "Opt-in: attach synthetic operational workflow (enrollments, staff "
                "memberships, instructor assignments/proposals, lessons, documents, "
                "exams, announcements, join requests, vehicle operations and a "
                "standalone service purchase) to the primary demo school (see "
                "--demo-school) and OSK Bulwar. Without this flag, only demo user "
                "personas, theory progress, promotions and driver-zone content are "
                "created."
            ),
        )
        parser.add_argument(
            "--with-synthetic-reviews",
            action="store_true",
            help=(
                "Opt-in: generate 40 clearly synthetic SchoolReview rows (public and "
                "pending, spread across many months) for --demo-school. Independent "
                "of --with-synthetic-school-data: either flag can be passed alone. "
                "Registered under the same scenario key, so --reset-demo-school-data "
                "removes them too."
            ),
        )
        parser.add_argument(
            "--presentation",
            default=DEFAULT_PRESENTATION_PROFILE["key"],
            choices=sorted(PRESENTATION_PROFILES),
            help=(
                "Identity of the school to present: its name and address, branches, "
                "categories with prices, fleet and staff. One file per school under "
                "apps/common/demo_seed/presentation/. Anything but the default also "
                "creates the school and implies --with-synthetic-school-data, because "
                "a presentation school with no scenario on it is an empty panel."
            ),
        )
        parser.add_argument(
            "--demo-school",
            default=None,
            help=(
                "Stable slug of the real Warsaw school to enrich with synthetic "
                "operational workflow when --with-synthetic-school-data is passed. "
                f"Defaults to the school of --presentation, that is '{DEMO_MANAGED_SCHOOL_SLUG}' "
                "(AUTOWERA). The school must exist (via seed_school_course_offers) and "
                "sell the categories the presentation profile names. The secondary "
                "multi-school instructor scenario always uses OSK Bulwar and is not "
                "configurable."
            ),
        )
        parser.add_argument(
            "--students",
            type=int,
            default=None,
            help=(
                "Size of the background student roster for the demo school. "
                "Defaults to the seeded 90. Raise it to see what a list, a counter "
                "and a paginated panel do at volume; the floor is 32, because the "
                "seed pins demo personas to fixed roster indices."
            ),
        )
        parser.add_argument(
            "--instructors",
            type=int,
            default=None,
            help=(
                "Size of the background instructor roster. Defaults to 12, floor 6. "
                "Students are assigned round-robin, so this also sets how long each "
                "instructor roster gets."
            ),
        )
        parser.add_argument(
            "--reset-demo-school-data",
            action="store_true",
            help=(
                "Do not seed. Instead, delete the registry-tracked synthetic school "
                "workflow rows (see --with-synthetic-school-data) for --demo-school "
                "and print a summary. Never touches real DrivingSchool/"
                "SchoolCourseOffer rows. Safe to run on an unseeded scenario (reports "
                "0 deleted) and safe to run repeatedly."
            ),
        )

    def handle(self, *args, **options):
        # Set before any seeding call so the background layer, four
        # frames down, reads the same profile. Exported rather than passed
        # because every layer in between would gain a parameter it has no
        # opinion about.
        for option, variable in (
            ("students", BACKGROUND_STUDENT_COUNT_ENV),
            ("instructors", BACKGROUND_INSTRUCTOR_COUNT_ENV),
        ):
            if options[option] is not None:
                os.environ[variable] = str(options[option])
        # a roster larger than the demo name pools would give two people
        # one name, and the generator that refuses it runs minutes later, inside
        # the transaction. Ask now, while nothing is written yet.
        assert_background_roster_fits_names()

        profile = get_presentation_profile(options["presentation"])
        demo_school_slug = options["demo_school"] or profile["school"]["key"]
        # A named school is asked for so somebody can be shown it working, and
        # that is the scenario. Choosing one without the other is a mistake this
        # would rather prevent than report.
        with_synthetic_school_data = options["with_synthetic_school_data"] or (
            profile is not DEFAULT_PRESENTATION_PROFILE
        )

        if options["reset_demo_school_data"]:
            deleted_count = reset_demo_school_data(demo_school_slug=demo_school_slug)
            write_demo_school_reset_summary(
                self.stdout,
                self.style,
                demo_school_slug=demo_school_slug,
                deleted_count=deleted_count,
            )
            return

        seed_demo_data(
            skip_offers=options["skip_offers"],
            with_admin=options["with_admin"],
            with_synthetic_school_data=with_synthetic_school_data,
            with_synthetic_reviews=options["with_synthetic_reviews"],
            demo_school_slug=demo_school_slug,
            profile=profile,
        )
        print_demo_seed_summary(
            self,
            with_admin=options["with_admin"],
            with_synthetic_school_data=with_synthetic_school_data,
            with_synthetic_reviews=options["with_synthetic_reviews"],
            demo_school_slug=demo_school_slug,
        )
