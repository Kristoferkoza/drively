"""When a proposed lesson has to be confirmed, with no dependency on the services.

The serializer showing the deadline and the service expiring the proposal read
the same window, so a change to it reaches both.
"""

from datetime import timedelta

LESSON_PROPOSAL_CONFIRMATION_WINDOW = timedelta(hours=24)


def get_lesson_confirmation_deadline(lesson):
    return lesson.starts_at - LESSON_PROPOSAL_CONFIRMATION_WINDOW
