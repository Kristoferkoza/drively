from django.db.models import QuerySet

from apps.driver_zone.models import LearnerDeclaration


def user_learner_declarations(*, user) -> QuerySet[LearnerDeclaration]:
    return LearnerDeclaration.objects.filter(user=user)
