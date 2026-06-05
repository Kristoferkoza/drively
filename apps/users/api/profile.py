from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken, TokenError

from apps.users.models import UserLoginEvent
from apps.users.serializers.profile import (
    AccountDeactivationSerializer,
    AccountOverviewSerializer,
    UserLoginEventSerializer,
    UserSerializer,
)


class MeView(generics.RetrieveUpdateAPIView):
    serializer_class = UserSerializer
    permission_classes = (IsAuthenticated,)

    def get_object(self):
        return self.request.user


class AccountOverviewView(generics.RetrieveAPIView):
    serializer_class = AccountOverviewSerializer
    permission_classes = (IsAuthenticated,)

    def get_object(self):
        return self.request.user

    def delete(self, request):
        serializer = AccountDeactivationSerializer(data=request.data)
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

        request.user.is_active = False
        request.user.save(update_fields=["is_active"])

        return Response(status=status.HTTP_204_NO_CONTENT)


class ProfileSecurityView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        events = list(
            UserLoginEvent.objects.filter(user=request.user).order_by(
                "-logged_at",
                "-id",
            )[:10]
        )
        current_login_event_id = events[0].pk if events else None
        serializer = UserLoginEventSerializer(
            events,
            many=True,
            context={"current_login_event_id": current_login_event_id},
        )
        return Response({"loginHistory": serializer.data})
