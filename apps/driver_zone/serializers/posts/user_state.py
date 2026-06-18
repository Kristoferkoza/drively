from apps.driver_zone.choices import (
    DriverZoneContentReportStatus,
    DriverZonePostKind,
)
from apps.driver_zone.models import (
    DriverZoneCompletedEducationalMaterial,
    DriverZoneContentReport,
    DriverZoneEducationalMaterialRating,
    DriverZoneSavedEducationalMaterial,
    DriverZoneSavedJobOffer,
)


class DriverZonePostUserStateMixin:
    def get_isReportedByMe(self, post):
        reported_post_ids = self.context.get("reported_post_ids")
        if reported_post_ids is not None:
            return post.pk in reported_post_ids

        request = self.context.get("request")
        if not request or not request.user.is_authenticated:
            return False

        return DriverZoneContentReport.objects.filter(
            user=request.user,
            post=post,
            status=DriverZoneContentReportStatus.OPEN,
        ).exists()

    def get_isSaved(self, post):
        if post.kind not in (
            DriverZonePostKind.EDUCATIONAL_MATERIAL,
            DriverZonePostKind.JOB_OFFER,
        ):
            return False

        saved_post_ids = self.context.get("saved_post_ids")
        if saved_post_ids is not None:
            return post.pk in saved_post_ids

        request = self.context.get("request")
        if not request or not request.user.is_authenticated:
            return False

        if post.kind == DriverZonePostKind.EDUCATIONAL_MATERIAL:
            return DriverZoneSavedEducationalMaterial.objects.filter(
                user=request.user,
                post=post,
            ).exists()

        return DriverZoneSavedJobOffer.objects.filter(
            user=request.user,
            post=post,
        ).exists()

    def get_isCompleted(self, post):
        if post.kind != DriverZonePostKind.EDUCATIONAL_MATERIAL:
            return False

        completed_post_ids = self.context.get("completed_post_ids")
        if completed_post_ids is not None:
            return post.pk in completed_post_ids

        request = self.context.get("request")
        if not request or not request.user.is_authenticated:
            return False

        return DriverZoneCompletedEducationalMaterial.objects.filter(
            user=request.user,
            post=post,
        ).exists()

    def get_myRating(self, post):
        if post.kind != DriverZonePostKind.EDUCATIONAL_MATERIAL:
            return None

        material_rating_values = self.context.get("material_rating_values")
        if material_rating_values is not None:
            return material_rating_values.get(post.pk)

        request = self.context.get("request")
        if not request or not request.user.is_authenticated:
            return None

        return (
            DriverZoneEducationalMaterialRating.objects.filter(
                user=request.user,
                post=post,
            )
            .values_list("value", flat=True)
            .first()
        )
