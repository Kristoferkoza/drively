from django.db.models import Q


def filter_by_words(queryset, query, fields):
    """Keep the rows where every typed word is in at least one of ``fields``.

    Whole-string matching per column never finds "Anna Nowak", because the two
    names sit in two columns. One filter per word, so over a many-valued
    relation two words may match two different related rows; such a caller
    needs ``distinct()``. A blank query returns the queryset untouched.
    """
    for word in (query or "").split():
        any_field = Q()
        for field in fields:
            any_field |= Q(**{f"{field}__icontains": word})
        queryset = queryset.filter(any_field)
    return queryset
