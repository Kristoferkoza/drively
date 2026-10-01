from rest_framework.permissions import IsAdminUser


class HasStaffPermission(IsAdminUser):
    """Staff who also hold one named Django permission.

    ``is_staff`` alone opens every operator surface, so each narrows it to the permission its own group carries.
    """

    required_permission: str

    @classmethod
    def granted_to(cls, user) -> bool:
        """The same answer outside a request, for a client told in advance what it may open."""
        return bool(user and user.is_staff and user.has_perm(cls.required_permission))

    def has_permission(self, request, view):
        return self.granted_to(request.user)
