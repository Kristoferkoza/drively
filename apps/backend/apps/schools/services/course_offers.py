def deactivate_course_offer(offer):
    """Take an offer off the price list and close it to new enrollments."""
    offer.is_active = False
    offer.accepts_enrollments = False
    offer.save(update_fields=("is_active", "accepts_enrollments", "updated_at"))
    return offer
