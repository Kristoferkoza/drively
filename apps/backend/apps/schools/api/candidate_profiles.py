"""The candidate's own view of their PKK profiles.

These routes deliberately do not require a course. The office issues a profile
on the candidate's own application (§ 5 ust. 2), often before they pick a
school, so somebody who already has a number has somewhere to put it.
"""

from django.db.models import F
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.db_scope import set_current_school

from ..models import CandidateProfile, CourseEnrollmentStatus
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
    block_for_school,
    release,
)
from .memberships import get_school_document_management_membership


@extend_schema_view(post=extend_schema(responses={200: CandidateProfileSerializer}))
class SchoolCandidateProfileActionView(APIView):
    """The school collects the profile from the starostwo, and returns it.

    The lookup carries the authorisation: a profile is reachable only through an
    active course of that person, in this school, for that category. A wrong
    category is a 404 rather than a 403, because a school teaching B has no
    business learning that a C profile exists.
    """

    permission_classes = (IsAuthenticated,)

    def post(self, request, school_uuid, profile_uuid, action: str):
        membership = get_school_document_management_membership(request.user, school_uuid)
        school = membership.school
        set_current_school(school.id)

        profile = get_object_or_404(
            CandidateProfile.objects.filter(
                uuid=profile_uuid,
                user__course_enrollments__school=school,
                user__course_enrollments__status=CourseEnrollmentStatus.ACTIVE,
                category=F("user__course_enrollments__category"),
            )
        )

        try:
            if action == "block":
                profile = block_for_school(profile, school=school)
            else:
                profile = release(profile)
        except CandidateProfileTransitionError as error:
            return Response({"detail": str(error)}, status=status.HTTP_409_CONFLICT)

        return Response(CandidateProfileSerializer(profile).data)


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
