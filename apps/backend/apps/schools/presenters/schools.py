def get_school_documentation_header(school) -> dict:
    """The school as it heads a lesson documentation card and its print."""
    return {
        "uuid": school.uuid,
        "name": school.name,
        "city": school.city,
        "street": school.street,
        "postalCode": school.postal_code,
        "registryNumber": school.registry_number,
        "registryAuthority": school.registry_authority,
    }
