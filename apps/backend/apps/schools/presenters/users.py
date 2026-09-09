"""User presentation helpers shared by school selectors, services and serializers."""


def get_public_author_name(user) -> str:
    """How a person is named on a page anyone can read.

    First name plus the initial of the surname, the way the demo reviews are
    written ("Karolina W."). Never the e-mail: the panel-wide display helper
    falls back to it when both name fields are empty, and a review is snapshot
    onto an indexable, cached public page - so a student who cleared their name
    for privacy had their address published instead.
    """
    if user is None:
        return "Kursant"
    first_name = (user.first_name or "").strip()
    last_name = (user.last_name or "").strip()
    if first_name and last_name:
        return f"{first_name} {last_name[0].upper()}."
    return first_name or "Kursant"


def get_user_display_name(user):
    """How a person is named in the panel: full name, or the e-mail if empty.

    ``None`` yields an empty string so call sites do not each need their own
    ``if user else ""`` guard, that guard is what made twenty copies of this
    two-line function drift apart across the modules.
    """
    if user is None:
        return ""
    full_name = f"{user.first_name} {user.last_name}".strip()
    return full_name or user.email


def get_membership_display_name(membership):
    """The same name, reached through a membership rather than a user.

        Lives next to the user version rather than in a serializer module:
    the presenter is the documented home for how a person is
        named, and fifteen call sites reach for this one. Keeping it beside the
        function it delegates to is what stops the two from drifting the way the
        twenty copies of the user version once did.
    """
    if membership is None:
        return ""
    return get_user_display_name(membership.user)
