from ..common import serializers


def format_enrollment_eligibility_error(eligibility):
    if eligibility["status"] == "MISSING_BIRTH_DATE":
        return "Uzupełnij datę urodzenia w profilu, aby zapisać się na ten kurs."

    if eligibility["status"] == "REQUIRES_EXISTING_LICENSE":
        required_category = eligibility["requiresExistingLicenseCategory"]
        if required_category:
            return (
                "Ta kategoria wymaga wcześniejszego posiadania prawa jazdy "
                f"kat. {required_category}."
            )

        return "Nie spełniasz wymagań dotyczących wcześniejszych uprawnień."

    eligible_from = eligibility["eligibleFrom"]
    if eligible_from:
        return (
            "Możesz rozpocząć tę kategorię najwcześniej "
            f"{eligible_from.strftime('%d.%m.%Y')}."
        )

    return "Nie spełniasz jeszcze wymagań formalnych dla tej kategorii prawa jazdy."


__all__ = ["format_enrollment_eligibility_error", "serializers"]
