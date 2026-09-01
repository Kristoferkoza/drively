from django.core.serializers.json import DjangoJSONEncoder
from django.http import JsonResponse
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema
from rest_framework import generics, status
from rest_framework.parsers import MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken, TokenError

from apps.common.image_uploads import (
    PROFILE_AVATAR_UPLOAD,
    delete_owned_media_url,
    save_normalized_image,
    validate_content_length,
)
from apps.common.throttling import MediaUploadThrottled, UserScopedRateThrottle
from apps.users.models import UserLoginEvent
from apps.users.serializers.api_responses import (
    AvatarUploadSerializer,
    ProfileSecurityResponseSerializer,
)
from apps.users.serializers.profile import (
    AccountDeactivationSerializer,
    AccountOverviewSerializer,
    UserLoginEventSerializer,
    UserSerializer,
)
from apps.users.services.anonymization import anonymize_user
from apps.users.services.data_export import build_user_data_export, export_file_name


class MeView(generics.RetrieveUpdateAPIView):
    # The consent screen reads pendingLegalDocuments from here (L26-OPER-08).
    legal_acceptance_exempt = True

    serializer_class = UserSerializer

    def get_object(self):
        return self.request.user


@extend_schema(
    request={"multipart/form-data": AvatarUploadSerializer},
    responses=UserSerializer,
)
class ProfileAvatarView(APIView):
    parser_classes = (MultiPartParser,)
    throttle_classes = (UserScopedRateThrottle,)
    upload_throttle_scope = "profile_avatar_upload"
    throttle_message = (
        "Zdjęcie profilowe było ostatnio często zmieniane. "
        "Kolejna zmiana będzie możliwa po odnowieniu limitu pięciu zmian "
        "na dobę."
    )

    def get_throttles(self):
        # Only the upload is limited. Deleting creates no file and costs no
        # moderation, and the upload limit already bounds the delete-then-upload
        # cycle, so a separate delete limit only produced a 429 that nothing in
        # the interface had warned about.
        if self.request.method == "DELETE":
            return ()

        self.throttle_scope = self.upload_throttle_scope
        return super().get_throttles()

    def throttled(self, request, wait):
        raise MediaUploadThrottled(self.throttle_message, wait)

    def post(self, request):
        validate_content_length(request, PROFILE_AVATAR_UPLOAD.max_file_size + 64 * 1024)
        previous_avatar_url = request.user.avatar_url
        avatar_url = save_normalized_image(
            request,
            request.FILES.get("image"),
            owner_uuid=request.user.uuid,
            spec=PROFILE_AVATAR_UPLOAD,
        )
        request.user.avatar_url = avatar_url
        request.user.save(update_fields=["avatar_url"])
        delete_owned_media_url(
            previous_avatar_url,
            allowed_folder=PROFILE_AVATAR_UPLOAD.folder,
        )
        return Response(UserSerializer(request.user).data)

    def delete(self, request):
        previous_avatar_url = request.user.avatar_url
        request.user.avatar_url = ""
        request.user.save(update_fields=["avatar_url"])
        delete_owned_media_url(
            previous_avatar_url,
            allowed_folder=PROFILE_AVATAR_UPLOAD.folder,
        )
        return Response(UserSerializer(request.user).data)


class AccountOverviewView(generics.RetrieveAPIView):
    serializer_class = AccountOverviewSerializer

    def get_object(self):
        return self.request.user

    def delete(self, request):
        serializer = AccountDeactivationSerializer(
            data=request.data,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)

        refresh = serializer.validated_data.get("refresh")
        if refresh:
            try:
                token = RefreshToken(refresh)
                token.blacklist()
            except TokenError:
                return Response(
                    {"detail": "Nieprawidłowy albo wygasły refresh token."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

        anonymize_user(request.user)

        return Response(status=status.HTTP_204_NO_CONTENT)


class AccountDataExportView(APIView):
    """Hands the person one file with everything the product holds about them.

    Throttled per user because it reads across every app: a held-down button
    would ask the database for the same broad set of rows over and over.
    """

    # Article 15 GDPR is a right, not a feature of the product, and a right
    # cannot be made conditional on agreeing to a new contract. Somebody who
    # refuses the updated terms is exactly the person most likely to want their
    # data out, and the gate must not stand in that doorway (L26-OPER-08).
    legal_acceptance_exempt = True

    throttle_classes = (UserScopedRateThrottle,)
    throttle_scope = "account_data_export"

    @extend_schema(
        responses={
            (200, "application/json"): OpenApiTypes.BINARY,
        },
    )
    def get(self, request):
        payload = build_user_data_export(request.user)
        response = JsonResponse(
            payload,
            encoder=DjangoJSONEncoder,
            json_dumps_params={"ensure_ascii": False, "indent": 2},
        )
        response["Content-Disposition"] = f'attachment; filename="{export_file_name(request.user)}"'
        return response


@extend_schema(responses=ProfileSecurityResponseSerializer)
class ProfileSecurityView(APIView):

    def get(self, request):
        events = list(
            UserLoginEvent.objects.filter(user=request.user).order_by(
                "-logged_at",
                "-id",
            )[:10]
        )
        # The token carries the login it was issued for, so "current" means the
        # session making this request rather than the most recent row.
        token = request.auth
        serializer = UserLoginEventSerializer(
            events,
            many=True,
            context={
                "current_login_event_uuid": token.get("login_event") if token else None,
            },
        )
        return Response({"loginHistory": serializer.data})
