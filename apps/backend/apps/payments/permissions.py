from rest_framework.permissions import IsAdminUser

PAYMENT_ADMIN_PERMISSION = "payments.manage_payment_admin"


class IsPaymentAdmin(IsAdminUser):
    """Staff who may run payment administration.

    Narrows the blanket is_staff gate: a request must come from a staff user who
    also holds ``payments.manage_payment_admin`` (granted through the Finanse
    group). Superusers pass, because ``has_perm`` is always true for them.
    """

    def has_permission(self, request, view):
        return super().has_permission(request, view) and request.user.has_perm(
            PAYMENT_ADMIN_PERMISSION
        )
