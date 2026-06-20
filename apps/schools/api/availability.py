from django.db import transaction
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from ..selectors.availability import (
    build_instructor_availability_profile,
    build_school_availability_payload,
    get_instructor_availability_profile,
)
from ..serializers.availability import (
    AvailabilityWriteSerializer,
    InstructorAvailabilityProfileSerializer,
    MyInstructorAvailabilitySerializer,
    SchoolAvailabilitySerializer,
)
from ..services.availability import (
    build_availability_change_preview,
    replace_availability_slots,
)
from .memberships import (
    get_instructor_availability_management_membership,
    get_school_availability_management_membership,
    get_school_availability_membership,
)


class SchoolAvailabilityView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_school_availability_membership(request.user, school_uuid)
        serializer = SchoolAvailabilitySerializer(
            build_school_availability_payload(membership.school)
        )
        return Response(serializer.data)

    @transaction.atomic
    def patch(self, request, school_uuid):
        membership = get_school_availability_management_membership(
            request.user,
            school_uuid,
        )
        serializer = AvailabilityWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        replace_availability_slots(membership.school, None, serializer.validated_data)
        response_serializer = SchoolAvailabilitySerializer(
            build_school_availability_payload(membership.school)
        )
        return Response(response_serializer.data)


class SchoolAvailabilityPreviewView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request, school_uuid):
        membership = get_school_availability_management_membership(
            request.user,
            school_uuid,
        )
        serializer = AvailabilityWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        return Response(
            build_availability_change_preview(
                membership.school,
                None,
                serializer.validated_data,
            )
        )


class MyInstructorAvailabilityView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_instructor_availability_management_membership(
            request.user,
            school_uuid,
        )
        serializer = MyInstructorAvailabilitySerializer(
            build_instructor_availability_profile(membership)
        )
        return Response(serializer.data)

    @transaction.atomic
    def patch(self, request, school_uuid):
        membership = get_instructor_availability_management_membership(
            request.user,
            school_uuid,
        )
        serializer = AvailabilityWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        replace_availability_slots(
            membership.school,
            membership,
            serializer.validated_data,
        )
        response_serializer = MyInstructorAvailabilitySerializer(
            build_instructor_availability_profile(membership)
        )
        return Response(response_serializer.data)


class MyInstructorAvailabilityPreviewView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request, school_uuid):
        membership = get_instructor_availability_management_membership(
            request.user,
            school_uuid,
        )
        serializer = AvailabilityWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        return Response(
            build_availability_change_preview(
                membership.school,
                membership,
                serializer.validated_data,
            )
        )


class InstructorAvailabilityDetailView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid, instructor_uuid):
        membership = get_school_availability_membership(request.user, school_uuid)
        instructor = get_instructor_availability_profile(
            membership.school,
            instructor_uuid,
        )
        serializer = InstructorAvailabilityProfileSerializer(
            build_instructor_availability_profile(instructor)
        )
        return Response(serializer.data)

    @transaction.atomic
    def patch(self, request, school_uuid, instructor_uuid):
        membership = get_school_availability_management_membership(
            request.user,
            school_uuid,
        )
        instructor = get_instructor_availability_profile(
            membership.school,
            instructor_uuid,
        )
        serializer = AvailabilityWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        replace_availability_slots(
            membership.school,
            instructor,
            serializer.validated_data,
        )
        response_serializer = InstructorAvailabilityProfileSerializer(
            build_instructor_availability_profile(instructor)
        )
        return Response(response_serializer.data)


class InstructorAvailabilityPreviewView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request, school_uuid, instructor_uuid):
        membership = get_school_availability_management_membership(
            request.user,
            school_uuid,
        )
        instructor = get_instructor_availability_profile(
            membership.school,
            instructor_uuid,
        )
        serializer = AvailabilityWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        return Response(
            build_availability_change_preview(
                membership.school,
                instructor,
                serializer.validated_data,
            )
        )
