from rest_framework import generics
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.driver_zone.models import LearnerDeclaration
from apps.driver_zone.serializers import (
    LearnerDeclarationListSerializer,
    LearnerDeclarationSerializer,
)


class LearnerDeclarationListCreateView(generics.ListCreateAPIView):
    """The learner's own record of steps taken outside the product.

    Private on purpose (owner's ruling of 2026-08-14): the school never sees
    these, so nobody can mistake a note for a document, and readiness stays the
    single source of what the school states.
    """

    permission_classes = (IsAuthenticated,)
    serializer_class = LearnerDeclarationSerializer

    def get_queryset(self):
        return LearnerDeclaration.objects.filter(user=self.request.user)

    def list(self, request, *args, **kwargs):
        serializer = LearnerDeclarationListSerializer({"items": self.get_queryset()})

        return Response(serializer.data)


class LearnerDeclarationDetailView(generics.DestroyAPIView):
    permission_classes = (IsAuthenticated,)
    serializer_class = LearnerDeclarationSerializer
    lookup_field = "uuid"
    lookup_url_kwarg = "declaration_uuid"

    def get_queryset(self):
        return LearnerDeclaration.objects.filter(user=self.request.user)
