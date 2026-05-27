from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from ..models import DrivingSchool
from ..permissions import SCHOOL_SETTINGS_VIEW_PERMISSION_KEYS
from .memberships import get_staff_membership_with_permissions
from ..serializers.settings import SchoolSettingsSerializer, SchoolSettingsUpdateSerializer


SCHOOL_SETTINGS_MANAGE_PERMISSION_KEYS = ("canEditSchoolSettings",)


def get_school_settings_membership(user, school_uuid):
    return get_staff_membership_with_permissions(
        user,
        school_uuid,
        SCHOOL_SETTINGS_VIEW_PERMISSION_KEYS,
        "Nie masz uprawnień do przeglądania ustawień tej szkoły.",
    )


def get_school_settings_management_membership(user, school_uuid):
    return get_staff_membership_with_permissions(
        user,
        school_uuid,
        SCHOOL_SETTINGS_MANAGE_PERMISSION_KEYS,
        "Nie masz uprawnień do edycji ustawień tej szkoły.",
    )


class SchoolSettingsView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_school_settings_membership(request.user, school_uuid)
        return Response(SchoolSettingsSerializer(membership.school).data)

    @transaction.atomic
    def patch(self, request, school_uuid):
        membership = get_school_settings_management_membership(request.user, school_uuid)
        school = get_object_or_404(
            DrivingSchool.objects.select_for_update(),
            pk=membership.school_id,
        )
        serializer = SchoolSettingsUpdateSerializer(
            school,
            data=request.data,
            partial=True,
        )
        serializer.is_valid(raise_exception=True)
        school = serializer.save()
        return Response(SchoolSettingsSerializer(school).data)
