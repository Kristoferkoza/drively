"""Feature flags the backend answers to.

The web keeps its own copy and the two are set together: a page switched off in the web while the backend still answers its anonymous API leaves the surface open to anyone reading a network tab, which for the marketplace is a regulatory matter rather than tidiness.
"""

from django.conf import settings
from rest_framework.exceptions import NotFound


class MarketplaceOnlyMixin:
    """A route that does not exist while the marketplace is off.

    404 rather than 403, the address not being part of this product, raised before `initial` runs authentication so a disabled route spends nobody's rate limit; mix it in ahead of the view class or `initial` is reached too late.
    """

    # None closes every method; a view whose reads outlive the marketplace names only its writes.
    marketplace_only_methods: tuple[str, ...] | None = None

    def initial(self, request, *args, **kwargs):
        closed = (
            self.marketplace_only_methods is None or request.method in self.marketplace_only_methods
        )
        if closed and not settings.FEATURE_MARKETPLACE:
            raise NotFound(code="feature_disabled")
        super().initial(request, *args, **kwargs)
