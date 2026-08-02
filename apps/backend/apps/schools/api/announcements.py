from django.shortcuts import get_object_or_404
from django.utils import timezone
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from ..models import SchoolAnnouncement, SchoolAnnouncementVisibility
from ..serializers.announcements import (
    SchoolAnnouncementSerializer,
    SchoolAnnouncementWriteSerializer,
)
from .memberships import (
    get_school_announcement_management_membership,
    get_school_announcement_membership,
)


@extend_schema_view(
    get=extend_schema(responses=SchoolAnnouncementSerializer(many=True)),
    post=extend_schema(
        request=SchoolAnnouncementWriteSerializer, responses={201: SchoolAnnouncementSerializer}
    ),
)
class SchoolAnnouncementListCreateView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_school_announcement_membership(request.user, school_uuid)
        announcements = (
            SchoolAnnouncement.objects.filter(
                school=membership.school,
                visibility__in=[
                    SchoolAnnouncementVisibility.STAFF,
                    SchoolAnnouncementVisibility.PUBLIC,
                ],
            )
            .select_related("author")
            .order_by("-pinned", "-published_at", "-created_at")
        )
        serializer = SchoolAnnouncementSerializer(announcements, many=True)
        return Response(serializer.data)

    def post(self, request, school_uuid):
        membership = get_school_announcement_management_membership(
            request.user,
            school_uuid,
        )
        serializer = SchoolAnnouncementWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        announcement = serializer.save(
            school=membership.school,
            author=request.user,
        )
        return Response(
            SchoolAnnouncementSerializer(announcement).data,
            status=status.HTTP_201_CREATED,
        )


@extend_schema(request=SchoolAnnouncementWriteSerializer, responses=SchoolAnnouncementSerializer)
class SchoolAnnouncementDetailView(APIView):
    permission_classes = (IsAuthenticated,)

    def get_object(self, request, school_uuid, announcement_uuid, *, for_update=False):
        membership = get_school_announcement_membership(request.user, school_uuid)
        queryset = SchoolAnnouncement.objects.filter(
            school=membership.school,
            uuid=announcement_uuid,
        )
        if for_update:
            queryset = queryset.select_for_update()
        else:
            queryset = queryset.select_related("author")
        return membership, get_object_or_404(queryset)

    def patch(self, request, school_uuid, announcement_uuid):
        membership = get_school_announcement_management_membership(
            request.user,
            school_uuid,
        )
        announcement = get_object_or_404(
            SchoolAnnouncement.objects.filter(school=membership.school),
            uuid=announcement_uuid,
        )
        serializer = SchoolAnnouncementWriteSerializer(
            announcement,
            data=request.data,
            partial=True,
        )
        serializer.is_valid(raise_exception=True)
        announcement = serializer.save(edited_at=timezone.now())
        return Response(SchoolAnnouncementSerializer(announcement).data)

    def delete(self, request, school_uuid, announcement_uuid):
        membership = get_school_announcement_management_membership(
            request.user,
            school_uuid,
        )
        announcement = get_object_or_404(
            SchoolAnnouncement.objects.filter(school=membership.school),
            uuid=announcement_uuid,
        )
        announcement.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
