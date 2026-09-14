import hashlib
import secrets

from django.conf import settings
from django.http import Http404
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.throttling import AtomicScopedRateThrottle

from ..models import ExamSession, TranslationLanguage
from ..response_serializers import (
    ExamSessionSerializer,
    GuestExamClaimResultSerializer,
)
from ..serializers import (
    CreateExamSessionSerializer,
    SubmitAnswerSerializer,
)
from ..services import (
    GuestExamLimitReachedError,
    InvalidAnswerError,
    StaleQuestionError,
    claim_guest_exam_sessions_for_user,
    create_guest_exam_session,
    finish_exam_session,
    get_session_for_guest,
    serialize_session_payload,
    submit_exam_answer,
)

GUEST_EXAM_COOKIE_PATH = "/"


def create_guest_exam_token() -> str:
    return secrets.token_urlsafe(32)


def hash_guest_exam_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def get_guest_exam_token(request) -> str | None:
    token = request.COOKIES.get(settings.THEORY_GUEST_EXAM_COOKIE_NAME, "").strip()
    return token or None


def get_or_create_guest_exam_identity(request) -> tuple[str, str, bool]:
    token = get_guest_exam_token(request)
    created = token is None
    token = token or create_guest_exam_token()
    return token, hash_guest_exam_token(token), created


def set_guest_exam_cookie(response, token: str):
    response.set_cookie(
        settings.THEORY_GUEST_EXAM_COOKIE_NAME,
        token,
        max_age=settings.THEORY_GUEST_EXAM_COOKIE_MAX_AGE_SECONDS,
        path=GUEST_EXAM_COOKIE_PATH,
        secure=not settings.DEBUG,
        httponly=True,
        samesite="Lax",
    )
    return response


def require_guest_exam_hash(request) -> str:
    token = get_guest_exam_token(request)
    if not token:
        raise Http404
    return hash_guest_exam_token(token)


@extend_schema(
    request=CreateExamSessionSerializer,
    responses={201: ExamSessionSerializer},
)
class GuestExamSessionCreateView(APIView):
    permission_classes = (AllowAny,)
    throttle_classes = (AtomicScopedRateThrottle,)
    throttle_scope = "guest_exam_create"

    def post(self, request):
        serializer = CreateExamSessionSerializer(data=request.data or {})
        serializer.is_valid(raise_exception=True)

        token, guest_key_hash, cookie_created = get_or_create_guest_exam_identity(request)
        raw_language = serializer.validated_data.get("language") or ""
        language = raw_language if raw_language in TranslationLanguage.values else None

        try:
            session = create_guest_exam_session(
                guest_key_hash=guest_key_hash,
                license_category_code=serializer.validated_data["licenseCategory"],
                language=language,
            )
        except GuestExamLimitReachedError:
            return Response(
                {
                    "code": "theory-guest-daily-exam-limit",
                    "detail": "Darmowy limit jednego egzaminu próbnego dziennie został wykorzystany.",
                    "freeExamAttemptsPerDay": 1,
                    "freeExamAttemptsRemainingToday": 0,
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        response = Response(serialize_session_payload(session), status=status.HTTP_201_CREATED)
        if cookie_created:
            set_guest_exam_cookie(response, token)
        return response


@extend_schema(request=None, responses=GuestExamClaimResultSerializer)
class GuestExamSessionClaimView(APIView):
    throttle_classes = (AtomicScopedRateThrottle,)
    throttle_scope = "guest_exam_claim"

    def post(self, request):
        try:
            guest_key_hash = require_guest_exam_hash(request)
        except Http404:
            return Response({"claimedCount": 0}, status=status.HTTP_200_OK)

        claimed_count = claim_guest_exam_sessions_for_user(
            user=request.user,
            guest_key_hash=guest_key_hash,
        )
        return Response({"claimedCount": claimed_count}, status=status.HTTP_200_OK)


@extend_schema(responses=ExamSessionSerializer)
class GuestExamSessionDetailView(APIView):
    permission_classes = (AllowAny,)
    throttle_classes = (AtomicScopedRateThrottle,)
    throttle_scope = "guest_exam_read"

    def get(self, request, session_id):
        guest_key_hash = require_guest_exam_hash(request)
        try:
            session = get_session_for_guest(
                guest_key_hash=guest_key_hash,
                session_id=session_id,
            )
        except ExamSession.DoesNotExist as exc:
            raise Http404 from exc

        return Response(serialize_session_payload(session))


@extend_schema(request=SubmitAnswerSerializer, responses=ExamSessionSerializer)
class GuestExamSessionAnswerView(APIView):
    permission_classes = (AllowAny,)
    throttle_classes = (AtomicScopedRateThrottle,)
    throttle_scope = "guest_exam_answer"

    def post(self, request, session_id):
        guest_key_hash = require_guest_exam_hash(request)
        serializer = SubmitAnswerSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            session = submit_exam_answer(
                guest_key_hash=guest_key_hash,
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

        session = get_session_for_guest(guest_key_hash=guest_key_hash, session_id=session.id)
        return Response(serialize_session_payload(session))


@extend_schema(request=None, responses=ExamSessionSerializer)
class GuestExamSessionFinishView(APIView):
    permission_classes = (AllowAny,)
    throttle_classes = (AtomicScopedRateThrottle,)
    throttle_scope = "guest_exam_answer"

    def post(self, request, session_id):
        guest_key_hash = require_guest_exam_hash(request)
        try:
            session = finish_exam_session(guest_key_hash=guest_key_hash, session_id=session_id)
        except ExamSession.DoesNotExist as exc:
            raise Http404 from exc

        session = get_session_for_guest(guest_key_hash=guest_key_hash, session_id=session.id)
        return Response(serialize_session_payload(session))
