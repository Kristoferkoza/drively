"""User presentation helpers shared by school selectors, services and serializers."""


def get_user_display_name(user):
    """How a person is named in the panel: full name, or the e-mail if empty.

    ``None`` yields an empty string so call sites do not each need their own
    ``if user else ""`` guard — that guard is what made twenty copies of this
    two-line function drift apart across the modules.
    """
    if user is None:
        return ""
    full_name = f"{user.first_name} {user.last_name}".strip()
    return full_name or user.email
