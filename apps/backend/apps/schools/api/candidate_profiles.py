"""The candidate's own view of their PKK profiles.

These routes deliberately do not require a course. The office issues a profile
on the candidate's own application (§ 5 ust. 2), often before they pick a
school, so somebody who already has a number has somewhere to put it.
"""

from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from ..models import CandidateProfile
from ..selectors.candidate_profiles import (
    get_live_candidate_profile,
    get_user_candidate_profiles,
)
from ..serializers.candidate_profiles import (
    CandidateProfileSerializer,
    CandidateProfileWriteSerializer,
)
from ..services.candidate_profile import (
    CandidateProfileTransitionError,
    assign_number,
)


@extend_schema_view(get=extend_schema(responses=CandidateProfileSerializer(many=True)))
class MyCandidateProfileListView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        profiles = get_user_candidate_profiles(request.user)
        return Response(CandidateProfileSerializer(profiles, many=True).data)


@extend_schema_view(
    put=extend_schema(
        request=CandidateProfileWriteSerializer,
        responses={200: CandidateProfileSerializer},
    )
)
class MyCandidateProfileDetailView(APIView):
    permission_classes = (IsAuthenticated,)

    def put(self, request, category: str):
        payload = CandidateProfileWriteSerializer(data=request.data)
        payload.is_valid(raise_exception=True)

        profile = self._live_profile(request.user, category.upper())

        try:
            assign_number(
                profile,
                number=payload.validated_data["pkkNumber"],
                issued_at=payload.validated_data.get("issuedAt", profile.issued_at),
            )
        except CandidateProfileTransitionError as error:
            return Response({"detail": str(error)}, status=status.HTTP_409_CONFLICT)

        return Response(CandidateProfileSerializer(profile).data)

    @staticmethod
    def _live_profile(user, category: str) -> CandidateProfile:
        """The profile in play for this category, or a fresh one.

        The selector declares the scope, which the insert below also needs: the
        policy checks the new row too, and a row nobody vouched for is refused.
        """
        profile = get_live_candidate_profile(user, category)
        if profile is not None:
            return profile

        return CandidateProfile.objects.create(user=user, category=category)
