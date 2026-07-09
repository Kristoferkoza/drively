PAYMENT_ADMIN_DEFAULT_LIST_LIMIT = 50
PAYMENT_ADMIN_MAX_LIST_LIMIT = 200


def get_payment_admin_list_limit(request) -> int:
    try:
        raw_limit = int(request.query_params.get("limit", PAYMENT_ADMIN_DEFAULT_LIST_LIMIT))
    except (TypeError, ValueError):
        return PAYMENT_ADMIN_DEFAULT_LIST_LIMIT
    return max(1, min(raw_limit, PAYMENT_ADMIN_MAX_LIST_LIMIT))


def filter_queryset_by_param(queryset, request, *, param: str, field: str):
    value = request.query_params.get(param)
    if value:
        return queryset.filter(**{field: value})
    return queryset
