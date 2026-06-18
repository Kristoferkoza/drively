from .common import serializers
from .lessons import DrivingLessonSerializer


class SchoolDashboardSerializer(serializers.Serializer):
    upcomingLessons = DrivingLessonSerializer(many=True)
    myTodayLessons = DrivingLessonSerializer(many=True)
    announcements = serializers.DictField()
    students = serializers.DictField()
    staff = serializers.DictField()
    vehicles = serializers.DictField()
    finances = serializers.ListField(child=serializers.DictField())
    reviews = serializers.DictField()
    pricing = serializers.DictField()
    myAvailability = serializers.DictField()
    schoolAvailability = serializers.DictField()
