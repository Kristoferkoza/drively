"""User presentation helpers shared by school selectors, services and serializers."""


def get_user_display_name(user):
    full_name = f"{user.first_name} {user.last_name}".strip()
    return full_name or user.email
