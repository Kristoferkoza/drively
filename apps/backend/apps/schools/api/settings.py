from django.db import transaction
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework.parsers import MultiPartParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.image_uploads import (
    SCHOOL_COVER_UPLOAD,
    SCHOOL_LOGO_UPLOAD,
    delete_owned_media_url,
    save_normalized_image,
    validate_content_length,
)
from apps.common.throttling import MediaUploadThrottled

from ..models import DrivingSchool
from ..serializers.settings import (
    SchoolJoinCodeSerializer,
    SchoolMediaUploadRequestSerializer,
    SchoolSettingsSerializer,
    SchoolSettingsUpdateSerializer,
)
from ..services.join_code import rotate_school_join_code
from ..throttling import SchoolUserScopedRateThrottle
from .memberships import get_staff_membership_with_capabilities


def get_school_settings_membership(user, school_uuid):
    return get_staff_membership_with_capabilities(
        user,
        school_uuid,
        ("settings:view",),
        "Nie masz uprawnień do przeglądania ustawień tej szkoły.",
    )


def get_school_settings_management_membership(user, school_uuid):
    return get_staff_membership_with_capabilities(
        user,
        school_uuid,
        ("settings:manage",),
        "Nie masz uprawnień do edycji ustawień tej szkoły.",
    )


@extend_schema_view(
    get=extend_schema(responses=SchoolSettingsSerializer),
    patch=extend_schema(request=SchoolSettingsUpdateSerializer, responses=SchoolSettingsSerializer),
)
class SchoolSettingsView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_school_settings_membership(request.user, school_uuid)
        return Response(
            SchoolSettingsSerializer(
                membership.school,
                context={"request": request},
            ).data,
        )

    @transaction.atomic
    def patch(self, request, school_uuid):
        membership = get_school_settings_management_membership(request.user, school_uuid)
        school = get_object_or_404(
            DrivingSchool.objects.select_for_update(),
            pk=membership.school_id,
        )
        serializer = SchoolSettingsUpdateSerializer(
            school,
            data=request.data,
            partial=True,
        )
        serializer.is_valid(raise_exception=True)
        school = serializer.save()
        return Response(
            SchoolSettingsSerializer(
                school,
                context={"request": request},
            ).data,
        )


@extend_schema(request=None, responses=SchoolJoinCodeSerializer)
class SchoolJoinCodeRotateView(APIView):
    """Rotate the school join code (ONB-03).

    A code that cannot be replaced is a secret that can only ever leak once and
    stay leaked. Rotation is the recovery path: the previous code stops working
    the moment this returns, because joining looks the code up on the school
    row and there is only ever one.
    """

    permission_classes = (IsAuthenticated,)

    @transaction.atomic
    def post(self, request, school_uuid):
        membership = get_school_settings_management_membership(request.user, school_uuid)
        school = get_object_or_404(
            DrivingSchool.objects.select_for_update(),
            pk=membership.school_id,
        )
        return Response({"joinCode": rotate_school_join_code(school)})


@extend_schema(
    request={"multipart/form-data": SchoolMediaUploadRequestSerializer},
    responses={200: SchoolSettingsSerializer, 204: None},
)
class SchoolMediaUploadView(APIView):
    permission_classes = (IsAuthenticated,)
    parser_classes = (MultiPartParser,)
    throttle_classes = (SchoolUserScopedRateThrottle,)
    media_spec = None
    model_field = ""
    upload_throttle_scope = ""
    delete_throttle_scope = ""
    throttle_message = (
        "Ten obraz szkoły był niedawno zmieniany. "
        "Kolejna zmiana będzie możliwa po upływie limitu 12 godzin."
    )

    def get_throttles(self):
        self.throttle_scope = (
            self.delete_throttle_scope
            if self.request.method == "DELETE"
            else self.upload_throttle_scope
        )
        return super().get_throttles()

    def throttled(self, request, wait):
        raise MediaUploadThrottled(self.throttle_message, wait)

    @transaction.atomic
    def post(self, request, school_uuid):
        membership = get_school_settings_management_membership(request.user, school_uuid)
        school = get_object_or_404(
            DrivingSchool.objects.select_for_update(),
            pk=membership.school_id,
        )
        validate_content_length(request, self.media_spec.max_file_size + 64 * 1024)
        previous_url = getattr(school, self.model_field)
        media_url = save_normalized_image(
            request,
            request.FILES.get("image"),
            owner_uuid=school.uuid,
            spec=self.media_spec,
        )
        setattr(school, self.model_field, media_url)
        school.save(update_fields=[self.model_field, "updated_at"])
        delete_owned_media_url(previous_url, allowed_folder=self.media_spec.folder)
        return Response(
            SchoolSettingsSerializer(
                school,
                context={"request": request},
            ).data,
        )

    @transaction.atomic
    def delete(self, request, school_uuid):
        membership = get_school_settings_management_membership(request.user, school_uuid)
        school = get_object_or_404(
            DrivingSchool.objects.select_for_update(),
            pk=membership.school_id,
        )
        previous_url = getattr(school, self.model_field)
        setattr(school, self.model_field, "")
        school.save(update_fields=[self.model_field, "updated_at"])
        delete_owned_media_url(previous_url, allowed_folder=self.media_spec.folder)
        return Response(
            SchoolSettingsSerializer(
                school,
                context={"request": request},
            ).data,
        )


class SchoolCoverImageView(SchoolMediaUploadView):
    media_spec = SCHOOL_COVER_UPLOAD
    model_field = "image_url"
    upload_throttle_scope = "school_cover_upload"
    delete_throttle_scope = "school_cover_delete"
    throttle_message = (
        "Zdjęcie w tle szkoły było niedawno zmieniane. "
        "Kolejna zmiana będzie możliwa po upływie limitu 12 godzin."
    )


class SchoolLogoView(SchoolMediaUploadView):
    media_spec = SCHOOL_LOGO_UPLOAD
    model_field = "logo_url"
    upload_throttle_scope = "school_logo_upload"
    delete_throttle_scope = "school_logo_delete"
    throttle_message = (
        "Logo szkoły było niedawno zmieniane. "
        "Kolejna zmiana będzie możliwa po upływie limitu 12 godzin."
    )
