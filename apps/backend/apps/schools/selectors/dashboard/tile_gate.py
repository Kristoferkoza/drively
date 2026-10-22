"""The one permission gate in front of a dashboard tile."""

from copy import deepcopy
from functools import wraps

from ...capabilities import has_capability


def dashboard_tile(capability, *, empty):
    """Answer a member without `capability` with the tile's `empty` shape, before any query runs."""

    def decorate(build):
        @wraps(build)
        def tile(membership):
            if not has_capability(membership, capability):
                # A copy, because the payload is handed on and the shape is shared by every call.
                return deepcopy(empty)
            return build(membership)

        return tile

    return decorate
