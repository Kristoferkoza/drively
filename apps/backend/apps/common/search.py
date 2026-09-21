from django.db.models import Q


def filter_by_words(queryset, query, fields):
    """Keep the rows where every typed word is in at least one of ``fields``.

    Whole-string matching per column never finds "Anna Nowak", because the two
    names sit in two columns. A blank query returns the queryset untouched.
    """
    condition = Q()
    for word in (query or "").split():
        any_field = Q()
        for field in fields:
            any_field |= Q(**{f"{field}__icontains": word})
        condition &= any_field
    return queryset.filter(condition) if condition else queryset
