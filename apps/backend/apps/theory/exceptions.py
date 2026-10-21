"""Theory refusals a client receives.

Each carries its status and code, so the default handler writes the body and
every call site answers the same way.
"""

from rest_framework import status
from rest_framework.exceptions import APIException


class TheoryAccessRequiredError(APIException):
    status_code = status.HTTP_403_FORBIDDEN
    default_detail = "Ta funkcja wymaga pełnego dostępu do teorii."
    default_code = "theory_access_required"


class AcceleratedExamAccessRequiredError(APIException):
    status_code = status.HTTP_403_FORBIDDEN
    default_detail = "Tryb przyspieszony wymaga pełnego dostępu do teorii."
    default_code = "accelerated_exam_requires_theory_access"


class TheoryCatalogNotPublishedError(APIException):
    status_code = status.HTTP_404_NOT_FOUND
    default_detail = "Baza pytań nie ma jeszcze opublikowanej wersji."
    default_code = "theory_catalog_not_published"


class FreeExamLimitReachedError(APIException):
    status_code = status.HTTP_403_FORBIDDEN
    default_detail = (
        "Darmowy egzamin próbny na dziś został już wykorzystany. Kolejny możesz zrobić "
        "jutro albo po uzyskaniu pełnego dostępu do teorii."
    )
    default_code = "free_exam_limit_reached"


class StaleQuestionError(APIException):
    """The submitted question is no longer the session's current one."""

    status_code = status.HTTP_409_CONFLICT
    default_detail = "To pytanie nie jest już aktualne."
    default_code = "stale_question"


class InvalidAnswerError(APIException):
    """The submitted answer is not one of the question's options."""

    status_code = status.HTTP_400_BAD_REQUEST
    default_detail = "Wybrana odpowiedź nie pasuje do pytania."
    default_code = "invalid_answer"


class UnknownOfflineQuestionsError(APIException):
    """No answer in an offline upload names a question the catalog still has."""

    status_code = status.HTTP_422_UNPROCESSABLE_ENTITY
    default_detail = "Żadne z pytań tego egzaminu nie istnieje już w bazie pytań."
    default_code = "offline_exam_unknown_questions"
