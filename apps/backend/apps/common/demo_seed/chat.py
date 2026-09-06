"""Course chat messages on the demo student's running course.

QA-34: the keyboard-semantics spec opens the thread and checks that the message
log is a named, focusable region. That region renders only once the thread has
a message, and no persona ever had one, so the spec skipped itself on every run.
One message from each side makes the log real and shows both bubble variants.
"""

from apps.schools.models import CourseChatMessage, CourseChatReadState

from .time_helpers import demo_datetime_at


def create_demo_chat_messages(*, enrollment, instructor, now):
    """Two messages, pinned in time; both sides have read the whole thread.

    Not registered on purpose: like documents and exams, the messages cascade
    from the registered enrollment (SEED-002), so the scenario teardown takes
    them without a registry row of their own. Written through the ORM rather
    than the chat service, which is what lets the seed pin `created_at`; the
    service would also notify each recipient, and a bell entry for a message
    both sides read three days ago would be noise, so there is none.
    """
    messages = (
        (
            instructor.user,
            demo_datetime_at(now, days_offset=-3, hour=17, minute=5),
            "Dzień dobry, na najbliższej jeździe zaczynamy od placu manewrowego. "
            "Proszę wziąć PKK i dokument tożsamości.",
        ),
        (
            enrollment.user,
            demo_datetime_at(now, days_offset=-3, hour=17, minute=20),
            "Dzień dobry, będę 10 minut wcześniej. Do zobaczenia!",
        ),
    )
    for sender, created_at, body in messages:
        message, _ = CourseChatMessage.objects.get_or_create(
            enrollment=enrollment,
            sender=sender,
            body=body,
        )
        # `created_at` is auto_now_add, so the seed pins it afterwards: the day
        # label in the thread and the order of the two bubbles depend on it.
        CourseChatMessage.objects.filter(pk=message.pk).update(created_at=created_at)

    # Read up to the last message on both sides, so the thread is a record of a
    # conversation rather than an unread badge on every screen of the demo.
    last_read_at = messages[-1][1]
    for user in (instructor.user, enrollment.user):
        CourseChatReadState.objects.update_or_create(
            enrollment=enrollment,
            user=user,
            defaults={"last_read_at": last_read_at},
        )
