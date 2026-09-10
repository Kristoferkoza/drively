import hashlib
import secrets

from django.conf import settings
from django.http import Http404
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework import generics, status
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.throttling import AtomicScopedRateThrottle
from apps.payments.entitlements import get_theory_access_status, user_has_theory_access

from .catalog_attribution import build_catalog_attribution
from .catalog_manifest import (
    build_catalog_bundle,
    build_catalog_manifest,
    build_manifest_etag,
)
from .constants import (
    DEFAULT_LICENSE_CATEGORY_CODE,
    LICENSE_CATEGORY_CODES,
    THEORY_CATEGORY_IDS,
)
from .models import ExamSession, Question, QuestionCatalogRelease, TranslationLanguage
from .response_serializers import (
    ExamAttemptSummarySerializer,
    ExamSessionSerializer,
    GuestExamClaimResultSerializer,
    OfflineExamUploadResultSerializer,
    TheoryCatalogAttributionSerializer,
    TheoryCatalogBundleSerializer,
    TheoryCatalogManifestSerializer,
    TheoryCategorySerializer,
    TheoryLicenseCategorySerializer,
    TheoryPracticeAnswerResultSerializer,
    TheoryPracticeQuestionSerializer,
    TheorySummarySerializer,
)
from .serializers import (
    CreateExamSessionSerializer,
    QuestionListSerializer,
    SubmitAnswerSerializer,
    SubmitMistakeAnswerSerializer,
    UploadOfflineExamSessionSerializer,
)
from .services import (
    GuestExamLimitReachedError,
    InvalidAnswerError,
    StaleQuestionError,
    UnknownOfflineQuestionsError,
    claim_guest_exam_sessions_for_user,
    create_exam_session,
    create_guest_exam_session,
    finish_exam_session,
    get_category_practice_questions,
    get_license_categories,
    get_quick_review_questions,
    get_session_for_guest,
    get_session_for_user,
    get_theory_categories,
    get_theory_mistakes,
    get_theory_summary,
    record_offline_exam_session,
    serialize_exam_attempt_summary,
    serialize_session_payload,
    submit_exam_answer,
    submit_theory_practice_answer,
)


def get_license_category_code(request) -> str:
    raw_value = (
        request.query_params.get("license_category")
        or request.query_params.get("licenseCategory")
        or DEFAULT_LICENSE_CATEGORY_CODE
    )
    code = raw_value.upper()
    if code not in LICENSE_CATEGORY_CODES:
        raise Http404
    return code


def resolve_language(request) -> str | None:
    raw = request.query_params.get("lang") or request.query_params.get("language")
    if raw and raw in TranslationLanguage.values:
        return raw
    return None


def ensure_theory_paid_access(request):
    if user_has_theory_access(request.user):
        return

    raise PermissionDenied(
        {
            "code": "theory-subscription-required",
            "detail": "Ta funkcja wymaga aktywnej subskrypcji teorii.",
        }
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


@extend_schema(responses=TheoryLicenseCategorySerializer(many=True))
class TheoryLicenseCategoryListView(APIView):

    def get(self, request):
        return Response(get_license_categories())


@extend_schema(responses=TheoryCategorySerializer(many=True))
class TheoryCategoryListView(APIView):

    def get(self, request):
        return Response(
            get_theory_categories(
                request.user,
                license_category_code=get_license_category_code(request),
            )
        )


class TheoryCategoryQuestionListView(generics.ListAPIView):
    serializer_class = QuestionListSerializer

    def list(self, request, *args, **kwargs):
        ensure_theory_paid_access(request)
        return super().list(request, *args, **kwargs)

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context["language"] = resolve_language(self.request)
        return context

    def get_queryset(self):
        category_id = self.kwargs["category_id"]
        if category_id not in THEORY_CATEGORY_IDS:
            raise Http404

        return get_category_practice_questions(
            self.request.user,
            category_id,
            license_category_code=get_license_category_code(self.request),
        )


@extend_schema(
    request=SubmitMistakeAnswerSerializer,
    responses={201: TheoryPracticeAnswerResultSerializer},
)
class TheoryCategoryQuestionAnswerView(APIView):

    def post(self, request, category_id, question_external_id):
        ensure_theory_paid_access(request)
        if category_id not in THEORY_CATEGORY_IDS:
            raise Http404

        serializer = SubmitMistakeAnswerSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            result = submit_theory_practice_answer(
                user=request.user,
                category_id=category_id,
                question_external_id=question_external_id,
                selected_answer=serializer.validated_data["selectedAnswer"],
                license_category_code=serializer.validated_data["licenseCategory"],
                client_answer_id=serializer.validated_data["clientAnswerId"],
                answered_at=serializer.validated_data["answeredAt"],
            )
        except Question.DoesNotExist as exc:
            raise Http404 from exc
        except InvalidAnswerError:
            return Response(
                {"code": "invalid-answer", "detail": "Wybrana odpowiedź nie pasuje do pytania."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(result, status=status.HTTP_201_CREATED)


@extend_schema(responses=TheoryPracticeQuestionSerializer(many=True))
class TheoryQuickReviewListView(APIView):

    def get(self, request):
        ensure_theory_paid_access(request)
        return Response(
            get_quick_review_questions(
                request.user,
                license_category_code=get_license_category_code(request),
                language=resolve_language(request),
            )
        )


@extend_schema(
    request=SubmitMistakeAnswerSerializer,
    responses={201: TheoryPracticeAnswerResultSerializer},
)
class TheoryQuickReviewAnswerView(APIView):

    def post(self, request, question_external_id):
        ensure_theory_paid_access(request)
        serializer = SubmitMistakeAnswerSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            result = submit_theory_practice_answer(
                user=request.user,
                question_external_id=question_external_id,
                selected_answer=serializer.validated_data["selectedAnswer"],
                license_category_code=serializer.validated_data["licenseCategory"],
                client_answer_id=serializer.validated_data["clientAnswerId"],
                answered_at=serializer.validated_data["answeredAt"],
            )
        except Question.DoesNotExist as exc:
            raise Http404 from exc
        except InvalidAnswerError:
            return Response(
                {"code": "invalid-answer", "detail": "Wybrana odpowiedź nie pasuje do pytania."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(result, status=status.HTTP_201_CREATED)


@extend_schema(responses=TheorySummarySerializer)
class TheorySummaryView(APIView):

    def get(self, request):
        return Response(
            get_theory_summary(
                request.user,
                license_category_code=get_license_category_code(request),
            )
        )


@extend_schema(responses=TheoryPracticeQuestionSerializer(many=True))
class TheoryMistakeListView(APIView):

    def get(self, request):
        ensure_theory_paid_access(request)
        return Response(
            get_theory_mistakes(
                request.user,
                license_category_code=get_license_category_code(request),
                language=resolve_language(request),
            )
        )


@extend_schema(
    request=SubmitMistakeAnswerSerializer,
    responses={201: TheoryPracticeAnswerResultSerializer},
)
class TheoryMistakeAnswerView(APIView):

    def post(self, request, question_external_id):
        ensure_theory_paid_access(request)
        serializer = SubmitMistakeAnswerSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            result = submit_theory_practice_answer(
                user=request.user,
                question_external_id=question_external_id,
                selected_answer=serializer.validated_data["selectedAnswer"],
                license_category_code=serializer.validated_data["licenseCategory"],
                client_answer_id=serializer.validated_data["clientAnswerId"],
                answered_at=serializer.validated_data["answeredAt"],
            )
        except Question.DoesNotExist as exc:
            raise Http404 from exc
        except InvalidAnswerError:
            return Response(
                {"code": "invalid-answer", "detail": "Wybrana odpowiedź nie pasuje do pytania."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(result, status=status.HTTP_201_CREATED)


class QuestionListView(generics.ListAPIView):
    serializer_class = QuestionListSerializer

    def list(self, request, *args, **kwargs):
        ensure_theory_paid_access(request)
        return super().list(request, *args, **kwargs)

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context["language"] = resolve_language(self.request)
        return context

    def get_queryset(self):
        return (
            Question.objects.filter(
                is_active=True,
                license_categories__code=get_license_category_code(self.request),
            )
            .distinct()
            .prefetch_related("options", "options__translations", "translations")
        )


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
            ExamSession.objects.filter(user=request.user).prefetch_related(
                "session_questions", "answers"
            ),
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
        sessions = (
            ExamSession.objects.filter(
                user=request.user,
                license_category_id=get_license_category_code(request),
            )
            .exclude(status="in-progress")
            .prefetch_related("session_questions", "answers")
            .order_by("-started_at")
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

    `200` says the attempt was already recorded, which is the normal answer to a
    phone whose queue was not emptied because the response got lost. Only `201`
    means a new attempt.

    There is no daily-limit check here on purpose: the catalog cannot be
    downloaded without paid theory access, so an offline exam only ever exists
    for an account that has no daily limit.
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


@extend_schema(responses=TheoryCatalogAttributionSerializer)
class TheoryCatalogAttributionView(APIView):
    """Where the questions come from, in one sentence, for anyone who asks.

    Open to everyone on purpose: the guest mock exam shows the same line as the
    signed-in screens, and an attribution that only logged-in people can read
    would not be an attribution.
    """

    permission_classes = (AllowAny,)

    def get(self, request):
        try:
            attribution = build_catalog_attribution()
        except QuestionCatalogRelease.DoesNotExist:
            return Response(
                {
                    "code": "theory-catalog-not-published",
                    "detail": "Baza pytań nie ma jeszcze opublikowanej wersji.",
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        return Response({"attribution": attribution})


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


@extend_schema(responses=TheoryCatalogManifestSerializer)
class TheoryCatalogManifestView(APIView):
    """Serves the complete catalog declaration for one licence category.

    The ETag is computed from the payload itself rather than from the release
    version, because a question withdrawn inside a published release changes
    what clients must hold while the version stays the same.
    """

    def get(self, request):
        access = get_theory_access_status(request.user)
        if not access["hasTheoryAccess"]:
            return Response(
                {
                    "code": "theory-access-required",
                    "detail": "Pobranie bazy pytań wymaga aktywnego dostępu do teorii.",
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        try:
            manifest = build_catalog_manifest(
                license_category=get_license_category_code(request),
                access_expires_at=access["theoryAccessExpiresAt"],
            )
        except QuestionCatalogRelease.DoesNotExist:
            return Response(
                {
                    "code": "theory-catalog-not-published",
                    "detail": "Baza pytań nie ma jeszcze opublikowanej wersji.",
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        etag = build_manifest_etag(manifest)
        if request.headers.get("If-None-Match") == etag:
            return Response(status=status.HTTP_304_NOT_MODIFIED, headers={"ETag": etag})

        return Response(manifest, headers={"ETag": etag})


@extend_schema(responses=TheoryCatalogBundleSerializer)
class TheoryCatalogBundleView(APIView):
    """The question content a device keeps while it has no network."""

    def get(self, request):
        if not user_has_theory_access(request.user):
            return Response(
                {
                    "code": "theory-access-required",
                    "detail": "Pobranie bazy pytań wymaga aktywnego dostępu do teorii.",
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        try:
            bundle = build_catalog_bundle(license_category=get_license_category_code(request))
        except QuestionCatalogRelease.DoesNotExist:
            return Response(
                {
                    "code": "theory-catalog-not-published",
                    "detail": "Baza pytań nie ma jeszcze opublikowanej wersji.",
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        return Response(bundle)
