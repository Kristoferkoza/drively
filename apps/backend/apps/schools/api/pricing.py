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
from ..serializers.course_variants import SchoolCourseVariantWriteSerializer
from ..serializers.pricing import (
    SchoolCourseOfferManagementSerializer,
    SchoolCourseOfferWriteSerializer,
)
from ..services.course_offers import deactivate_course_offer
from ..services.offer_verification import (
    drop_verification_if_variants_changed,
    snapshot_verified_variants,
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
        offer = get_object_or_404(lock_school_course_offer(membership.school), uuid=offer_uuid)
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
        deactivate_course_offer(offer)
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
        deactivate_course_offer(offer)
        response_serializer = SchoolCourseOfferManagementSerializer(
            get_written_course_offer(offer.pk)
        )
        return Response(response_serializer.data)


def _locked_offer(membership, offer_uuid):
    # Locked, so two variant saves on one offer settle the default mark in order.
    return get_object_or_404(lock_school_course_offer(membership.school), uuid=offer_uuid)


def _written_offer_response(offer, status_code=status.HTTP_200_OK):
    return Response(
        SchoolCourseOfferManagementSerializer(get_written_course_offer(offer.pk)).data,
        status=status_code,
    )


@extend_schema(
    request=SchoolCourseVariantWriteSerializer,
    responses={201: SchoolCourseOfferManagementSerializer},
)
class SchoolCourseVariantCreateView(APIView):

    @transaction.atomic
    def post(self, request, school_uuid, offer_uuid):
        membership = get_school_pricing_management_membership(request.user, school_uuid)
        offer = _locked_offer(membership, offer_uuid)
        serializer = SchoolCourseVariantWriteSerializer(data=request.data, context={"offer": offer})
        serializer.is_valid(raise_exception=True)
        variants_before = snapshot_verified_variants(offer)
        serializer.save()
        drop_verification_if_variants_changed(offer, variants_before)
        return _written_offer_response(offer, status.HTTP_201_CREATED)


@extend_schema_view(
    patch=extend_schema(
        request=SchoolCourseVariantWriteSerializer, responses=SchoolCourseOfferManagementSerializer
    ),
    delete=extend_schema(responses={204: None}),
)
class SchoolCourseVariantDetailView(APIView):
    """One variant of an offer, saved or removed without touching the others."""

    def _locked_variant(self, request, school_uuid, offer_uuid, variant_uuid):
        membership = get_school_pricing_management_membership(request.user, school_uuid)
        offer = _locked_offer(membership, offer_uuid)
        return offer, get_object_or_404(offer.variants.all(), uuid=variant_uuid)

    @transaction.atomic
    def patch(self, request, school_uuid, offer_uuid, variant_uuid):
        offer, variant = self._locked_variant(request, school_uuid, offer_uuid, variant_uuid)
        serializer = SchoolCourseVariantWriteSerializer(
            variant, data=request.data, partial=True, context={"offer": offer}
        )
        serializer.is_valid(raise_exception=True)
        variants_before = snapshot_verified_variants(offer)
        serializer.save()
        drop_verification_if_variants_changed(offer, variants_before)
        return _written_offer_response(offer)

    @transaction.atomic
    def delete(self, request, school_uuid, offer_uuid, variant_uuid):
        offer, variant = self._locked_variant(request, school_uuid, offer_uuid, variant_uuid)
        variants_before = snapshot_verified_variants(offer)
        variant.delete()
        drop_verification_if_variants_changed(offer, variants_before)
        return Response(status=status.HTTP_204_NO_CONTENT)
