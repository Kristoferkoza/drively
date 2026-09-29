from collections.abc import Sequence
from typing import TYPE_CHECKING

from django.conf import settings
from django.core import signing
from django.shortcuts import redirect
from django.urls import reverse
from django.utils.crypto import get_random_string
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.authentication import BaseAuthentication
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import BaseThrottle
from rest_framework.views import APIView

from apps.common.brand import BRAND_SLUG

if TYPE_CHECKING:
    from rest_framework.permissions import _PermissionClass
from apps.common.frontend_urls import build_frontend_url
from apps.common.query_serializers import read_query
from apps.common.throttling import AtomicScopedRateThrottle
from apps.users.models import SocialAuthTokenKind
from apps.users.selectors.accounts import get_social_account, get_user_by_email
from apps.users.serializers.api_responses import (
    AuthSessionResponseSerializer,
    SocialOnboardingPreviewSerializer,
)
from apps.users.serializers.social_auth import (
    SocialAuthOnboardingCompleteSerializer,
    SocialAuthOnboardingPreviewSerializer,
    SocialAuthSessionSerializer,
)
from apps.users.services.social_auth import (
    SocialOAuthConfigurationError,
    SocialOAuthError,
    SocialOAuthMissingEmailError,
    SocialProfile,
    build_authorization_url,
    create_social_auth_token,
    exchange_code_for_social_profile,
    get_provider_config,
    get_supported_provider,
    update_social_account_login,
)

from ..serializers.queries import SocialOAuthCallbackQuerySerializer

SOCIAL_OAUTH_STATE_SALT = f"{BRAND_SLUG}.social-oauth-state"


class SocialOAuthMixin:
    permission_classes: "Sequence[_PermissionClass]" = (AllowAny,)
    throttle_classes: Sequence[type[BaseThrottle]] = (AtomicScopedRateThrottle,)
    throttle_scope = "oauth"
    authentication_classes: Sequence[type[BaseAuthentication]] = ()

    def get_callback_uri(self, request, provider: str) -> str:
        fallback_uri = request.build_absolute_uri(
            reverse("auth-oauth-callback", kwargs={"provider": provider})
        )
        return get_provider_config(provider, fallback_uri).redirect_uri

    def redirect_with_error(self, code: str):
        return redirect(build_frontend_url("/logowanie", {"socialAuthError": code}))


@extend_schema(responses={302: None})
class SocialOAuthStartView(SocialOAuthMixin, APIView):
    def get(self, request, provider: str):
        try:
            provider = get_supported_provider(provider)
            redirect_uri = self.get_callback_uri(request, provider)
            config = get_provider_config(provider, redirect_uri)
        except SocialOAuthConfigurationError:
            return self.redirect_with_error("provider_not_configured")

        state = get_random_string(48)
        response = redirect(build_authorization_url(config, state))
        response.set_cookie(
            settings.OAUTH_STATE_COOKIE_NAME,
            signing.dumps(
                {
                    "provider": provider,
                    "state": state,
                    "redirectUri": config.redirect_uri,
                },
                salt=SOCIAL_OAUTH_STATE_SALT,
            ),
            max_age=settings.OAUTH_STATE_MAX_AGE_SECONDS,
            httponly=True,
            secure=not settings.DEBUG,
            samesite="Lax",
            path="/api/v1/auth/oauth/",
        )
        return response


@extend_schema(responses={302: None})
class SocialOAuthCallbackView(SocialOAuthMixin, APIView):
    def get(self, request, provider: str):
        try:
            provider = get_supported_provider(provider)
        except SocialOAuthConfigurationError:
            return self.redirect_with_error("invalid_provider")

        query = read_query(SocialOAuthCallbackQuerySerializer, request)
        if query.get("error"):
            return self.redirect_with_error("provider_cancelled")

        state_payload = self.get_state_payload(request, provider, query.get("state"))
        if not state_payload:
            return self.redirect_with_error("invalid_state")

        code = query.get("code")
        if not code:
            return self.redirect_with_error("missing_code")

        try:
            profile = exchange_code_for_social_profile(
                provider=provider,
                code=code,
                redirect_uri=state_payload["redirectUri"],
            )
        except SocialOAuthMissingEmailError:
            return self.redirect_with_error("missing_email")
        except SocialOAuthError:
            return self.redirect_with_error("provider_error")

        response = self.create_frontend_redirect(profile)
        response.delete_cookie(settings.OAUTH_STATE_COOKIE_NAME, path="/api/v1/auth/oauth/")
        return response

    def get_state_payload(self, request, provider: str, query_state: str | None) -> dict | None:
        cookie_value = request.COOKIES.get(settings.OAUTH_STATE_COOKIE_NAME)
        if not cookie_value or not query_state:
            return None

        try:
            payload = signing.loads(
                cookie_value,
                salt=SOCIAL_OAUTH_STATE_SALT,
                max_age=settings.OAUTH_STATE_MAX_AGE_SECONDS,
            )
        except signing.BadSignature:
            return None

        if not isinstance(payload, dict):
            return None
        if payload.get("provider") != provider:
            return None
        if payload.get("state") != query_state:
            return None
        if not isinstance(payload.get("redirectUri"), str):
            return None
        return payload

    def create_frontend_redirect(self, profile: SocialProfile):
        social_account = get_social_account(profile.provider, profile.provider_user_id)
        if social_account:
            if not social_account.user.is_active:
                return self.redirect_with_error("inactive_account")

            update_social_account_login(social_account)
            raw_token, _ = create_social_auth_token(
                kind=SocialAuthTokenKind.LOGIN,
                profile=profile,
                user=social_account.user,
            )
            return redirect(build_frontend_url("/logowanie/social/callback", {"token": raw_token}))

        if get_user_by_email(profile.email) is not None:
            return self.redirect_with_error("email_exists")

        raw_token, _ = create_social_auth_token(
            kind=SocialAuthTokenKind.ONBOARDING,
            profile=profile,
        )
        return redirect(
            build_frontend_url("/rejestracja/social/uzupelnij/start", {"token": raw_token})
        )


@extend_schema(
    request=SocialAuthSessionSerializer,
    responses=AuthSessionResponseSerializer,
)
class SocialAuthSessionView(APIView):
    permission_classes = (AllowAny,)
    throttle_classes = (AtomicScopedRateThrottle,)
    throttle_scope = "oauth"
    authentication_classes = ()

    def post(self, request):
        serializer = SocialAuthSessionSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        return Response(serializer.save(), status=status.HTTP_200_OK)


@extend_schema(
    request=SocialAuthOnboardingPreviewSerializer,
    responses=SocialOnboardingPreviewSerializer,
)
class SocialAuthOnboardingPreviewView(APIView):
    permission_classes = (AllowAny,)
    throttle_classes = (AtomicScopedRateThrottle,)
    throttle_scope = "oauth"
    authentication_classes = ()

    def post(self, request):
        serializer = SocialAuthOnboardingPreviewSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        return Response(serializer.data, status=status.HTTP_200_OK)


@extend_schema(
    request=SocialAuthOnboardingCompleteSerializer,
    responses=AuthSessionResponseSerializer,
)
class SocialAuthOnboardingCompleteView(APIView):
    permission_classes = (AllowAny,)
    throttle_classes = (AtomicScopedRateThrottle,)
    throttle_scope = "oauth"
    authentication_classes = ()

    def post(self, request):
        serializer = SocialAuthOnboardingCompleteSerializer(
            data=request.data,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)
        return Response(serializer.save(), status=status.HTTP_200_OK)
