"""Course chat messages on the demo student's running course.

The message log renders as a named region only once the thread has a message, and no persona ever had one, so the keyboard-semantics spec skipped itself on every run.
"""

from apps.schools.models import CourseChatMessage, CourseChatReadState

from .time_helpers import demo_datetime_at


def create_demo_chat_messages(*, enrollment, instructor, now):
    """Two messages, pinned in time; both sides have read the whole thread.

    Not registered, the messages cascading from the enrollment, and written through the ORM so the seed can pin `created_at`: the chat service would also ring a bell for a message both sides read three days ago.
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
