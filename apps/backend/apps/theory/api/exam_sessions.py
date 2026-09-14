from django.http import Http404
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.payments.entitlements import get_theory_access_status

from ..models import ExamSession, TranslationLanguage
from ..response_serializers import (
    ExamAttemptSummarySerializer,
    ExamSessionSerializer,
    OfflineExamUploadResultSerializer,
)
from ..selectors import (
    get_finished_exam_attempts,
    get_user_exam_sessions,
)
from ..serializers import (
    CreateExamSessionSerializer,
    SubmitAnswerSerializer,
    UploadOfflineExamSessionSerializer,
)
from ..services import (
    InvalidAnswerError,
    StaleQuestionError,
    UnknownOfflineQuestionsError,
    create_exam_session,
    finish_exam_session,
    get_session_for_user,
    record_offline_exam_session,
    serialize_exam_attempt_summary,
    serialize_session_payload,
    submit_exam_answer,
)
from .access import ensure_theory_paid_access, get_license_category_code


@extend_schema(
    request=CreateExamSessionSerializer,
    responses={201: ExamSessionSerializer},
)
class ExamSessionCreateView(APIView):

    def post(self, request):
        access_status = get_theory_access_status(request.user)
        if not access_status["canCreateExamSession"]:
            return Response(
                {
                    "code": "theory-daily-free-exam-limit",
                    "detail": "Darmowy limit jednego egzaminu próbnego dziennie został wykorzystany.",
                    "access": access_status,
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        serializer = CreateExamSessionSerializer(data=request.data or {})
        serializer.is_valid(raise_exception=True)

        raw_language = serializer.validated_data.get("language") or ""
        language = raw_language if raw_language in TranslationLanguage.values else None
        session = create_exam_session(
            request.user,
            license_category_code=serializer.validated_data["licenseCategory"],
            language=language,
        )
        return Response(serialize_session_payload(session), status=status.HTTP_201_CREATED)


@extend_schema(responses=ExamSessionSerializer)
class ExamSessionDetailView(APIView):

    def get(self, request, session_id):
        session = get_object_or_404(
            get_user_exam_sessions(request.user),
            id=session_id,
        )
        return Response(serialize_session_payload(session))


@extend_schema(request=SubmitAnswerSerializer, responses=ExamSessionSerializer)
class ExamSessionAnswerView(APIView):

    def post(self, request, session_id):
        serializer = SubmitAnswerSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            session = submit_exam_answer(
                user=request.user,
                session_id=session_id,
                question_id=str(serializer.validated_data["questionId"]),
                selected_answer=serializer.validated_data.get("selectedAnswer"),
            )
        except ExamSession.DoesNotExist as exc:
            raise Http404 from exc
        except StaleQuestionError:
            return Response(
                {"code": "stale-question", "detail": "To pytanie nie jest już aktualne."},
                status=status.HTTP_409_CONFLICT,
            )
        except InvalidAnswerError:
            return Response(
                {"code": "invalid-answer", "detail": "Wybrana odpowiedź nie pasuje do pytania."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        session = get_session_for_user(user=request.user, session_id=session.id)
        return Response(serialize_session_payload(session))


@extend_schema(request=None, responses=ExamSessionSerializer)
class ExamSessionFinishView(APIView):

    def post(self, request, session_id):
        try:
            session = finish_exam_session(user=request.user, session_id=session_id)
        except ExamSession.DoesNotExist as exc:
            raise Http404 from exc

        session = get_session_for_user(user=request.user, session_id=session.id)
        return Response(serialize_session_payload(session))


@extend_schema(responses=ExamAttemptSummarySerializer(many=True))
class ExamAttemptListView(APIView):

    def get(self, request):
        sessions = get_finished_exam_attempts(
            request.user,
            get_license_category_code(request),
        )
        return Response([serialize_exam_attempt_summary(session) for session in sessions])


@extend_schema(
    request=UploadOfflineExamSessionSerializer,
    responses={
        200: OfflineExamUploadResultSerializer,
        201: OfflineExamUploadResultSerializer,
    },
)
class OfflineExamSessionUploadView(APIView):
    """Take an exam solved with no network into history, once.

    `200` means the attempt was already recorded and only `201` a new one, and there is no daily limit to check: the catalog needs paid access to download at all.
    """

    def post(self, request):
        ensure_theory_paid_access(request)
        serializer = UploadOfflineExamSessionSerializer(data=request.data or {})
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        try:
            upload = record_offline_exam_session(
                user=request.user,
                license_category_code=data["licenseCategory"],
                client_session_id=data["clientSessionId"],
                started_at=data["startedAt"],
                finished_at=data["finishedAt"],
                answers=data["answers"],
            )
        except UnknownOfflineQuestionsError:
            return Response(
                {
                    "code": "offline-exam-unknown-questions",
                    "detail": ("Żadne z pytań tego egzaminu nie istnieje już w bazie pytań."),
                },
                status=status.HTTP_422_UNPROCESSABLE_ENTITY,
            )

        return Response(
            {
                **serialize_exam_attempt_summary(upload.session),
                "skippedQuestions": upload.skipped,
            },
            status=(status.HTTP_201_CREATED if upload.created else status.HTTP_200_OK),
        )
