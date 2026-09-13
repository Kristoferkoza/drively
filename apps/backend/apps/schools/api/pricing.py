from django.db import transaction
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from ..selectors.course_offers import (
    get_school_course_offer,
    get_school_course_offers,
    get_written_course_offer,
    lock_school_course_offer,
)
from ..serializers.pricing import (
    SchoolCourseOfferManagementSerializer,
    SchoolCourseOfferWriteSerializer,
)
from .memberships import get_school_pricing_management_membership, get_school_pricing_membership


@extend_schema_view(
    get=extend_schema(responses=SchoolCourseOfferManagementSerializer(many=True)),
    post=extend_schema(
        request=SchoolCourseOfferWriteSerializer,
        responses={201: SchoolCourseOfferManagementSerializer},
    ),
)
class SchoolCourseOfferListCreateView(APIView):

    def get(self, request, school_uuid):
        membership = get_school_pricing_membership(request.user, school_uuid)
        serializer = SchoolCourseOfferManagementSerializer(
            get_school_course_offers(membership.school),
            many=True,
        )
        return Response(serializer.data)

    @transaction.atomic
    def post(self, request, school_uuid):
        membership = get_school_pricing_management_membership(request.user, school_uuid)
        serializer = SchoolCourseOfferWriteSerializer(
            data=request.data,
            context={"school": membership.school},
        )
        serializer.is_valid(raise_exception=True)
        offer = serializer.save()
        response_serializer = SchoolCourseOfferManagementSerializer(
            get_written_course_offer(offer.pk)
        )
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)


@extend_schema_view(
    get=extend_schema(responses=SchoolCourseOfferManagementSerializer),
    patch=extend_schema(
        request=SchoolCourseOfferWriteSerializer, responses=SchoolCourseOfferManagementSerializer
    ),
    delete=extend_schema(responses={204: None}),
)
class SchoolCourseOfferDetailView(APIView):

    def get_object(self, school, offer_uuid):
        return get_object_or_404(get_school_course_offer(school), uuid=offer_uuid)

    def get(self, request, school_uuid, offer_uuid):
        membership = get_school_pricing_membership(request.user, school_uuid)
        offer = self.get_object(membership.school, offer_uuid)
        return Response(SchoolCourseOfferManagementSerializer(offer).data)

    @transaction.atomic
    def patch(self, request, school_uuid, offer_uuid):
        membership = get_school_pricing_management_membership(request.user, school_uuid)
        offer = self.get_object(membership.school, offer_uuid)
        serializer = SchoolCourseOfferWriteSerializer(
            offer,
            data=request.data,
            partial=True,
            context={"school": membership.school},
        )
        serializer.is_valid(raise_exception=True)
        offer = serializer.save()
        response_serializer = SchoolCourseOfferManagementSerializer(
            get_written_course_offer(offer.pk)
        )
        return Response(response_serializer.data)

    @transaction.atomic
    def delete(self, request, school_uuid, offer_uuid):
        membership = get_school_pricing_management_membership(request.user, school_uuid)
        offer = get_object_or_404(
            lock_school_course_offer(membership.school),
            uuid=offer_uuid,
        )
        offer.is_active = False
        offer.accepts_enrollments = False
        offer.save(update_fields=("is_active", "accepts_enrollments", "updated_at"))
        return Response(status=status.HTTP_204_NO_CONTENT)


@extend_schema(request=None, responses=SchoolCourseOfferManagementSerializer)
class SchoolCourseOfferDeactivateView(APIView):

    @transaction.atomic
    def post(self, request, school_uuid, offer_uuid):
        membership = get_school_pricing_management_membership(request.user, school_uuid)
        offer = get_object_or_404(
            lock_school_course_offer(membership.school),
            uuid=offer_uuid,
        )
        offer.is_active = False
        offer.accepts_enrollments = False
        offer.save(update_fields=("is_active", "accepts_enrollments", "updated_at"))
        response_serializer = SchoolCourseOfferManagementSerializer(
            get_written_course_offer(offer.pk)
        )
        return Response(response_serializer.data)
