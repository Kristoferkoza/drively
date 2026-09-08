from rest_framework.permissions import IsAdminUser


class HasStaffPermission(IsAdminUser):
    """Staff who also hold one named Django permission.

    ``is_staff`` alone opens every operator surface, so each of them narrows it
    to the permission its own group carries. Superusers pass, because
    ``has_perm`` is always true for them.
    """

    required_permission: str

    def has_permission(self, request, view):
        return super().has_permission(request, view) and request.user.has_perm(
            self.required_permission
        )
