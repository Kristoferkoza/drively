from apps.driver_zone.choices import (
    DriverZoneMaterialPriceType,
    DriverZonePostKind,
)
from apps.payments.entitlements import user_has_driver_zone_material_access


class DriverZoneModerationSubmissionAccessMixin:
    def get_requiresPayment(self, post):
        return (
            post.kind == DriverZonePostKind.EDUCATIONAL_MATERIAL
            and post.is_drively_intermediated
            and post.price_type
            in (
                DriverZoneMaterialPriceType.PAID,
                DriverZoneMaterialPriceType.FREEMIUM,
            )
            and bool(post.price_amount)
        )

    def get_hasAccess(self, post):
        if not self.get_requiresPayment(post):
            return True

        request = self.context.get("request")
        if not request or not request.user.is_authenticated:
            return False

        return user_has_driver_zone_material_access(
            request.user,
            str(post.uuid),
            premium_included=post.is_premium_included,
        )

    def get_paymentSourceType(self, post):
        if not self.get_requiresPayment(post):
            return ""

        return "driver_zone_material"

    def get_content(self, post):
        if self.get_requiresPayment(post) and not self.get_hasAccess(post):
            return post.excerpt

        return post.content
