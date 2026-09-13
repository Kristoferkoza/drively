from rest_framework import generics
from rest_framework.response import Response

from apps.driver_zone.selectors.declarations import user_learner_declarations
from apps.driver_zone.serializers import (
    LearnerDeclarationListSerializer,
    LearnerDeclarationSerializer,
)


class LearnerDeclarationListCreateView(generics.ListCreateAPIView):
    """The learner's own record of steps taken outside the product.

    Private, so nobody mistakes a note for a document and readiness stays the single source of what the school states.
    """

    serializer_class = LearnerDeclarationSerializer

    def get_queryset(self):
        return user_learner_declarations(user=self.request.user)

    def list(self, request, *args, **kwargs):
        serializer = LearnerDeclarationListSerializer({"items": self.get_queryset()})

        return Response(serializer.data)


class LearnerDeclarationDetailView(generics.DestroyAPIView):
    serializer_class = LearnerDeclarationSerializer
    lookup_field = "uuid"
    lookup_url_kwarg = "declaration_uuid"

    def get_queryset(self):
        return user_learner_declarations(user=self.request.user)
