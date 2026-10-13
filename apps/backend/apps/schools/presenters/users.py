"""User presentation helpers shared by school selectors, services and serializers."""


def get_public_author_name(user) -> str:
    """How a person is named on a page anyone can read: first name and surname initial.
    Never the e-mail the panel helper falls back to, because a review is cached on a
    public page.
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
    ``None`` yields an empty string, so call sites need no guard of their own.
    """
    if user is None:
        return ""
    full_name = f"{user.first_name} {user.last_name}".strip()
    return full_name or user.email


def format_person_with_role(role: str, name: str) -> str:
    """A person inside a sentence, as "instruktor: Anna Nowak", which never needs declining."""
    return f"{role}: {name}"


def get_membership_display_name(membership):
    """The same name, reached through a membership rather than a user; kept beside the
    user version so the two cannot drift.
    """
    if membership is None:
        return ""
    return get_user_display_name(membership.user)
