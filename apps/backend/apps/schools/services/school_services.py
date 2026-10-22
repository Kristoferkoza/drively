def deactivate_school_service(service):
    """Take a service off sale; its past orders keep pointing at it."""
    service.is_active = False
    service.save(update_fields=("is_active", "updated_at"))
    return service
