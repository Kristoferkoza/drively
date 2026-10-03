from functools import cached_property

from rest_framework import serializers
from rest_framework.response import Response

from apps.common.query_serializers import read_query


def lock_for_write(instance):
    """The same row, locked until the surrounding transaction ends."""
    return type(instance).objects.select_for_update().get(pk=instance.pk)


def filter_queryset_by_param(queryset, params, *, param: str, field: str):
    value = params.get(param)
    if value:
        return queryset.filter(**{field: value})
    return queryset


def filter_queryset_by_active(queryset, params):
    """``isActive`` narrows only when it reads ``true`` or ``false``; anything else keeps every row."""
    is_active = params.get("isActive")
    if is_active in {"true", "false"}:
        return queryset.filter(is_active=is_active == "true")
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

    query_serializer_class: type[serializers.Serializer] | None = None

    @cached_property
    def query(self):
        """The validated query string, read once for the filters and the page alike."""

        return read_query(self.query_serializer_class, self.request)

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        total_count = queryset.count()
        offset, limit = self.query["offset"], self.query["limit"]
        serializer = self.get_serializer(queryset[offset : offset + limit], many=True)
        return Response({"items": serializer.data, "totalCount": total_count})
