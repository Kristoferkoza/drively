from django.core.serializers.json import DjangoJSONEncoder
from django.db import transaction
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
from apps.common.throttling import (
    AtomicScopedRateThrottle,
    MediaUploadThrottled,
    UserScopedRateThrottle,
)
from apps.users.exceptions import InvalidRefreshToken
from apps.users.selectors.accounts import get_recent_login_events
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
    # The consent screen reads pendingLegalDocuments from here.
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
        # Only the upload is limited: deleting creates no file, and the upload
        # limit already bounds the delete-then-upload cycle.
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
            owner_uuid=request.user.uuid,
        )
        return Response(UserSerializer(request.user).data)

    def delete(self, request):
        previous_avatar_url = request.user.avatar_url
        request.user.avatar_url = ""
        request.user.save(update_fields=["avatar_url"])
        delete_owned_media_url(
            previous_avatar_url,
            allowed_folder=PROFILE_AVATAR_UPLOAD.folder,
            owner_uuid=request.user.uuid,
        )
        return Response(UserSerializer(request.user).data)


class AccountOverviewView(generics.RetrieveAPIView):
    serializer_class = AccountOverviewSerializer
    throttle_scope = "current_password_check"

    def get_throttles(self):
        # Only the deletion checks the password; reading the overview keeps the defaults.
        if self.request.method == "DELETE":
            return [AtomicScopedRateThrottle()]
        return super().get_throttles()

    def get_object(self):
        return self.request.user

    @transaction.atomic
    def delete(self, request):
        # Imported here: apps.schools imports this app, so the dependency only
        # runs the other way when it is needed.
        from apps.schools.services.membership import reject_last_full_access_account_deletion

        serializer = AccountDeactivationSerializer(
            data=request.data,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)
        reject_last_full_access_account_deletion(request.user)

        refresh = serializer.validated_data.get("refresh")
        if refresh:
            try:
                token = RefreshToken(refresh)
                token.blacklist()
            except TokenError:
                raise InvalidRefreshToken from None

        anonymize_user(request.user)

        return Response(status=status.HTTP_204_NO_CONTENT)


class AccountDataExportView(APIView):
    """Hands the person one file with everything the product holds about them.

    Throttled per user because it reads across every app, and a held-down button would ask for the same broad set of rows repeatedly.
    """

    # Art. 15 GDPR is a right rather than a feature, so it cannot be made
    # conditional on accepting a new contract: whoever refuses the updated terms
    # is the person most likely to want their data out.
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
        events = list(get_recent_login_events(request.user))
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
