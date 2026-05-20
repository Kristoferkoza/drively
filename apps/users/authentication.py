from rest_framework.exceptions import AuthenticationFailed
from rest_framework_simplejwt.authentication import JWTAuthentication


class EmailVerifiedJWTAuthentication(JWTAuthentication):
    """JWT authentication that blocks active but unverified user accounts."""

    def authenticate(self, request):
        result = super().authenticate(request)
        if result is None:
            return None

        user, validated_token = result
        if user.email_verified_at:
            return user, validated_token

        raise AuthenticationFailed(
            {
                "detail": "Potwierdź adres e-mail, aby korzystać z aplikacji.",
                "code": "email_not_verified",
            },
            code="email_not_verified",
        )
