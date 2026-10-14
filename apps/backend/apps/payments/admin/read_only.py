from django.contrib import admin


class OperatorApiOnlyAdmin(admin.ModelAdmin):
    """Read-only: the payment services and the operator API make each change and record its author."""

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False
