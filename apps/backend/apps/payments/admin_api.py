from rest_framework import serializers
from rest_framework.response import Response

from apps.common.pagination import get_limit_query_param, get_offset_query_param

PAYMENT_ADMIN_DEFAULT_LIST_LIMIT = 50
PAYMENT_ADMIN_MAX_LIST_LIMIT = 200


def get_payment_admin_list_limit(request) -> int:
    """How many rows one page of an internal list holds.

    The shared reader with this panel's own bounds, so an internal list reads ``limit`` exactly like every other list in the product.
    """

    return get_limit_query_param(
        request,
        default=PAYMENT_ADMIN_DEFAULT_LIST_LIMIT,
        max_value=PAYMENT_ADMIN_MAX_LIST_LIMIT,
    )


def filter_queryset_by_param(queryset, request, *, param: str, field: str):
    value = request.query_params.get(param)
    if value:
        return queryset.filter(**{field: value})
    return queryset


def paginated_list_response(item_serializer_class):
    """The list response shape the whole product answers with: a page and the total.

    Built from the row serializer rather than written out once per list, because that is the only thing that differs between them.
    """

    name = item_serializer_class.__name__.removesuffix("Serializer") + "ListResponseSerializer"
    return type(
        name,
        (serializers.Serializer,),
        {
            "items": item_serializer_class(many=True),
            "totalCount": serializers.IntegerField(min_value=0),
        },
    )


class PaymentAdminListMixin:
    """Answer with one page and the number of rows behind it.

    A bare capped list told nobody how much it left out, so a screen built on it could not say whether page one was the whole story.
    """

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        total_count = queryset.count()
        offset = get_offset_query_param(request)
        limit = get_payment_admin_list_limit(request)
        serializer = self.get_serializer(queryset[offset : offset + limit], many=True)
        return Response({"items": serializer.data, "totalCount": total_count})
