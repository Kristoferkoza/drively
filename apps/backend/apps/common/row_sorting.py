def sort_rows(rows, sort_by, keys, *, default=""):
    """``rows`` ordered by a ``<key>-asc`` or ``<key>-desc`` value from ``keys``.

    An unknown value falls back to ``default``, else to the incoming order. A missing value goes
    last in both directions; equal values keep their incoming order, the query's tie-break.
    """
    name, _, direction = (sort_by or "").rpartition("-")
    if name not in keys or direction not in ("asc", "desc"):
        name, _, direction = default.rpartition("-")
        if name not in keys:
            return rows

    key = keys[name]
    present = [row for row in rows if key(row) is not None]
    missing = [row for row in rows if key(row) is None]
    present.sort(key=key, reverse=direction == "desc")
    return present + missing
