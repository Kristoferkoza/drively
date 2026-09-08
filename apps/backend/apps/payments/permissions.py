from apps.common.permissions import HasStaffPermission

PAYMENT_ADMIN_PERMISSION = "payments.manage_payment_admin"
# The group that carries the permission, created by migration 0030. Named here
# so seeds and fixtures grant access the same way an administrator does.
PAYMENT_ADMIN_GROUP = "Finanse"


class IsPaymentAdmin(HasStaffPermission):
    """Staff who may run payment administration."""

    required_permission = PAYMENT_ADMIN_PERMISSION
