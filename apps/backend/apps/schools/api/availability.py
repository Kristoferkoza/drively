from django.db import transaction
from drf_spectacular.utils import extend_schema, extend_schema_view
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
from ..serializers.schedule_responses import AvailabilityChangePreviewSerializer
from ..services.availability import (
    build_availability_change_preview,
    create_availability_date_exception,
    delete_availability_date_exception,
    replace_availability_slots,
)
from .memberships import (
    get_instructor_availability_management_membership,
    get_school_availability_management_membership,
    get_school_availability_membership,
)


def _validate_single_date_exception(data):
    serializer = AvailabilityWriteSerializer(data={"dateExceptions": [data]})
    serializer.is_valid(raise_exception=True)
    return serializer.validated_data["dateExceptions"][0]


def _build_school_availability_response(school):
    serializer = SchoolAvailabilitySerializer(build_school_availability_payload(school))
    return Response(serializer.data)


def _build_my_instructor_availability_response(membership):
    serializer = MyInstructorAvailabilitySerializer(
        build_instructor_availability_profile(membership)
    )
    return Response(serializer.data)


def _build_instructor_availability_response(instructor):
    serializer = InstructorAvailabilityProfileSerializer(
        build_instructor_availability_profile(instructor)
    )
    return Response(serializer.data)


@extend_schema(request=None, responses={201: SchoolAvailabilitySerializer})
class SchoolAvailabilityDateExceptionListView(APIView):
    permission_classes = (IsAuthenticated,)

    @transaction.atomic
    def post(self, request, school_uuid):
        membership = get_school_availability_management_membership(
            request.user,
            school_uuid,
        )
        create_availability_date_exception(
            membership.school,
            None,
            _validate_single_date_exception(request.data),
        )
        return _build_school_availability_response(membership.school)


@extend_schema(responses={204: None})
class SchoolAvailabilityDateExceptionDetailView(APIView):
    permission_classes = (IsAuthenticated,)

    @transaction.atomic
    def delete(self, request, school_uuid, exception_uuid):
        membership = get_school_availability_management_membership(
            request.user,
            school_uuid,
        )
        delete_availability_date_exception(membership.school, None, exception_uuid)
        return _build_school_availability_response(membership.school)


@extend_schema(request=None, responses={201: MyInstructorAvailabilitySerializer})
class MyInstructorAvailabilityDateExceptionListView(APIView):
    permission_classes = (IsAuthenticated,)

    @transaction.atomic
    def post(self, request, school_uuid):
        membership = get_instructor_availability_management_membership(
            request.user,
            school_uuid,
        )
        create_availability_date_exception(
            membership.school,
            membership,
            _validate_single_date_exception(request.data),
        )
        return _build_my_instructor_availability_response(membership)


@extend_schema(responses={204: None})
class MyInstructorAvailabilityDateExceptionDetailView(APIView):
    permission_classes = (IsAuthenticated,)

    @transaction.atomic
    def delete(self, request, school_uuid, exception_uuid):
        membership = get_instructor_availability_management_membership(
            request.user,
            school_uuid,
        )
        delete_availability_date_exception(
            membership.school,
            membership,
            exception_uuid,
        )
        return _build_my_instructor_availability_response(membership)


@extend_schema(request=None, responses={201: InstructorAvailabilityProfileSerializer})
class InstructorAvailabilityDateExceptionListView(APIView):
    permission_classes = (IsAuthenticated,)

    @transaction.atomic
    def post(self, request, school_uuid, instructor_uuid):
        membership = get_school_availability_management_membership(
            request.user,
            school_uuid,
        )
        instructor = get_instructor_availability_profile(
            membership.school,
            instructor_uuid,
        )
        create_availability_date_exception(
            membership.school,
            instructor,
            _validate_single_date_exception(request.data),
        )
        return _build_instructor_availability_response(instructor)


@extend_schema(responses={204: None})
class InstructorAvailabilityDateExceptionDetailView(APIView):
    permission_classes = (IsAuthenticated,)

    @transaction.atomic
    def delete(self, request, school_uuid, instructor_uuid, exception_uuid):
        membership = get_school_availability_management_membership(
            request.user,
            school_uuid,
        )
        instructor = get_instructor_availability_profile(
            membership.school,
            instructor_uuid,
        )
        delete_availability_date_exception(
            membership.school,
            instructor,
            exception_uuid,
        )
        return _build_instructor_availability_response(instructor)


@extend_schema_view(
    get=extend_schema(responses=SchoolAvailabilitySerializer),
    patch=extend_schema(
        request=AvailabilityWriteSerializer, responses=SchoolAvailabilitySerializer
    ),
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


@extend_schema(request=AvailabilityWriteSerializer, responses=AvailabilityChangePreviewSerializer)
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


@extend_schema_view(
    get=extend_schema(responses=MyInstructorAvailabilitySerializer),
    patch=extend_schema(
        request=AvailabilityWriteSerializer,
        responses=MyInstructorAvailabilitySerializer,
    ),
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


@extend_schema(request=AvailabilityWriteSerializer, responses=AvailabilityChangePreviewSerializer)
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


@extend_schema_view(
    get=extend_schema(responses=InstructorAvailabilityProfileSerializer),
    patch=extend_schema(
        request=AvailabilityWriteSerializer,
        responses=InstructorAvailabilityProfileSerializer,
    ),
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


@extend_schema(request=AvailabilityWriteSerializer, responses=AvailabilityChangePreviewSerializer)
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
