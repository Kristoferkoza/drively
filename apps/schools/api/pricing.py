from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from ..models import SchoolCourseOffer
from ..serializers.pricing import (
    SchoolCourseOfferManagementSerializer,
    SchoolCourseOfferWriteSerializer,
)
from .memberships import get_school_pricing_management_membership, get_school_pricing_membership


class SchoolCourseOfferListCreateView(APIView):
    permission_classes = (IsAuthenticated,)

    def get_queryset(self, school):
        return (
            SchoolCourseOffer.objects.filter(school=school)
            .select_related("category")
            .prefetch_related("variants", "extras")
            .order_by("category__display_order", "category__code", "base_price")
        )

    def get(self, request, school_uuid):
        membership = get_school_pricing_membership(request.user, school_uuid)
        serializer = SchoolCourseOfferManagementSerializer(
            self.get_queryset(membership.school),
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
            SchoolCourseOffer.objects.select_related("category").prefetch_related("variants", "extras").get(
                pk=offer.pk
            )
        )
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)


class SchoolCourseOfferDetailView(APIView):
    permission_classes = (IsAuthenticated,)

    def get_object(self, school, offer_uuid):
        return get_object_or_404(
            SchoolCourseOffer.objects.filter(school=school)
            .select_related("category")
            .prefetch_related("variants", "extras"),
            uuid=offer_uuid,
        )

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
            SchoolCourseOffer.objects.select_related("category").prefetch_related("variants", "extras").get(
                pk=offer.pk
            )
        )
        return Response(response_serializer.data)

    @transaction.atomic
    def delete(self, request, school_uuid, offer_uuid):
        membership = get_school_pricing_management_membership(request.user, school_uuid)
        offer = get_object_or_404(
            SchoolCourseOffer.objects.select_for_update().filter(school=membership.school),
            uuid=offer_uuid,
        )
        offer.is_active = False
        offer.accepts_enrollments = False
        offer.save(update_fields=("is_active", "accepts_enrollments", "updated_at"))
        return Response(status=status.HTTP_204_NO_CONTENT)


class SchoolCourseOfferDeactivateView(APIView):
    permission_classes = (IsAuthenticated,)

    @transaction.atomic
    def post(self, request, school_uuid, offer_uuid):
        membership = get_school_pricing_management_membership(request.user, school_uuid)
        offer = get_object_or_404(
            SchoolCourseOffer.objects.select_for_update().filter(school=membership.school),
            uuid=offer_uuid,
        )
        offer.is_active = False
        offer.accepts_enrollments = False
        offer.save(update_fields=("is_active", "accepts_enrollments", "updated_at"))
        response_serializer = SchoolCourseOfferManagementSerializer(
            SchoolCourseOffer.objects.select_related("category").prefetch_related("variants", "extras").get(
                pk=offer.pk
            )
        )
        return Response(response_serializer.data)
