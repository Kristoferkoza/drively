from ..models import CourseEnrollment
from ..serializers import sync_required_course_documents


def ensure_school_course_documents(school):
    enrollments = (
        CourseEnrollment.objects.filter(school=school)
        .select_related("user", "course_offer", "course_offer__category")
        .prefetch_related("documents")
    )
    for enrollment in enrollments:
        sync_required_course_documents(enrollment)
