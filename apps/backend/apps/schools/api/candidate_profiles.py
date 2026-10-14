"""The candidate's own view of their PKK profiles, read only.

No course required, because § 5 ust. 2 has the office issue a profile on the candidate's own application, often before they pick a school. The number is recorded by the school, on the PKK document it received.
"""

from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.db_scope import set_current_school

from ..selectors.candidate_profiles import (
    get_school_candidate_profile,
    get_user_candidate_profiles,
)
from ..serializers.candidate_profiles import CandidateProfileSerializer
from ..services.candidate_profile import block_for_school, release
from .memberships import get_school_document_management_membership


@extend_schema_view(post=extend_schema(request=None, responses={200: CandidateProfileSerializer}))
class SchoolCandidateProfileActionView(APIView):
    """The school collects the profile from the starostwo, and returns it.

    The lookup carries the authorisation, and a wrong category is a 404: a school teaching B has no business learning that a C profile exists.
    """

    def post(self, request, school_uuid, profile_uuid, action: str):
        membership = get_school_document_management_membership(request.user, school_uuid)
        school = membership.school
        set_current_school(school.id)

        profile = get_object_or_404(
            get_school_candidate_profile(school),
            uuid=profile_uuid,
        )

        if action == "block":
            profile = block_for_school(profile, school=school)
        else:
            profile = release(profile, school=school)
        return Response(CandidateProfileSerializer(profile).data)


@extend_schema_view(get=extend_schema(responses=CandidateProfileSerializer(many=True)))
class MyCandidateProfileListView(APIView):

    def get(self, request):
        profiles = get_user_candidate_profiles(request.user)
        return Response(CandidateProfileSerializer(profiles, many=True).data)
