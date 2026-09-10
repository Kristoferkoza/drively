"""Feature flags the backend answers to.

The web keeps its own copy in `apps/web/src/lib/feature-flags`, and the two are
meant to be set together. A page switched off in the web while the backend still
answers its anonymous API leaves the surface open to anyone who reads a network
tab, which for the marketplace is the regulatory reason the pilot dropped it
(`docs/backlog/pilot-2026.md` §1), not a matter of tidiness.
"""

from django.conf import settings
from rest_framework.exceptions import NotFound


class MarketplaceOnlyMixin:
    """A route that does not exist while the marketplace is off.

    404 rather than 403: the pilot does not sell a listing service, so the
    honest answer is that the address is not part of this product, which is the
    same answer the web proxy gives for the pages above it. Raised before
    `initial` runs authentication and throttling, so a disabled route spends
    nobody's rate limit.

    Mix in first, ahead of the view class, or `initial` will not be reached in
    time.
    """

    def initial(self, request, *args, **kwargs):
        if not settings.FEATURE_MARKETPLACE:
            raise NotFound()
        super().initial(request, *args, **kwargs)
