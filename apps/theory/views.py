from django.http import Http404
from django.shortcuts import get_object_or_404
from rest_framework import generics, status
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.payments.entitlements import get_theory_access_status, user_has_theory_access

from .constants import (
    DEFAULT_LICENSE_CATEGORY_CODE,
    LICENSE_CATEGORY_CODES,
    THEORY_CATEGORY_IDS,
)
from .models import ExamSession, Question, TranslationLanguage
from .serializers import (
    CreateExamSessionSerializer,
    QuestionListSerializer,
    SubmitAnswerSerializer,
    SubmitMistakeAnswerSerializer,
)
from .services import (
    InvalidAnswerError,
    StaleQuestionError,
    create_exam_session,
    finish_exam_session,
    get_category_practice_questions,
    get_license_categories,
    get_quick_review_questions,
    get_session_for_user,
    get_theory_categories,
    get_theory_mistakes,
    get_theory_summary,
    serialize_exam_attempt_summary,
    serialize_session_payload,
    submit_exam_answer,
    submit_quick_review_answer,
    submit_theory_category_answer,
    submit_theory_mistake_answer,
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


class TheoryLicenseCategoryListView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        return Response(get_license_categories())


class TheoryCategoryListView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        return Response(
            get_theory_categories(
                request.user,
                license_category_code=get_license_category_code(request),
            )
        )


class TheoryCategoryQuestionListView(generics.ListAPIView):
    permission_classes = (IsAuthenticated,)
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


class TheoryCategoryQuestionAnswerView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request, category_id, question_external_id):
        ensure_theory_paid_access(request)
        if category_id not in THEORY_CATEGORY_IDS:
            raise Http404

        serializer = SubmitMistakeAnswerSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            result = submit_theory_category_answer(
                user=request.user,
                category_id=category_id,
                question_external_id=question_external_id,
                selected_answer=serializer.validated_data["selectedAnswer"],
                license_category_code=serializer.validated_data["licenseCategory"],
            )
        except Question.DoesNotExist as exc:
            raise Http404 from exc
        except InvalidAnswerError:
            return Response(
                {"code": "invalid-answer", "detail": "Wybrana odpowiedź nie pasuje do pytania."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(result, status=status.HTTP_201_CREATED)


class TheoryQuickReviewListView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        ensure_theory_paid_access(request)
        return Response(
            get_quick_review_questions(
                request.user,
                license_category_code=get_license_category_code(request),
                language=resolve_language(request),
            )
        )


class TheoryQuickReviewAnswerView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request, question_external_id):
        ensure_theory_paid_access(request)
        serializer = SubmitMistakeAnswerSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            result = submit_quick_review_answer(
                user=request.user,
                question_external_id=question_external_id,
                selected_answer=serializer.validated_data["selectedAnswer"],
                license_category_code=serializer.validated_data["licenseCategory"],
            )
        except Question.DoesNotExist as exc:
            raise Http404 from exc
        except InvalidAnswerError:
            return Response(
                {"code": "invalid-answer", "detail": "Wybrana odpowiedź nie pasuje do pytania."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(result, status=status.HTTP_201_CREATED)


class TheorySummaryView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        return Response(
            get_theory_summary(
                request.user,
                license_category_code=get_license_category_code(request),
            )
        )


class TheoryMistakeListView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        ensure_theory_paid_access(request)
        return Response(
            get_theory_mistakes(
                request.user,
                license_category_code=get_license_category_code(request),
                language=resolve_language(request),
            )
        )


class TheoryMistakeAnswerView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request, question_external_id):
        ensure_theory_paid_access(request)
        serializer = SubmitMistakeAnswerSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            result = submit_theory_mistake_answer(
                user=request.user,
                question_external_id=question_external_id,
                selected_answer=serializer.validated_data["selectedAnswer"],
                license_category_code=serializer.validated_data["licenseCategory"],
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
    permission_classes = (IsAuthenticated,)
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


class ExamSessionCreateView(APIView):
    permission_classes = (IsAuthenticated,)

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


class ExamSessionDetailView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, session_id):
        session = get_object_or_404(
            ExamSession.objects.filter(user=request.user).prefetch_related(
                "session_questions", "answers"
            ),
            id=session_id,
        )
        return Response(serialize_session_payload(session))


class ExamSessionAnswerView(APIView):
    permission_classes = (IsAuthenticated,)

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


class ExamSessionFinishView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request, session_id):
        try:
            session = finish_exam_session(user=request.user, session_id=session_id)
        except ExamSession.DoesNotExist as exc:
            raise Http404 from exc

        session = get_session_for_user(user=request.user, session_id=session.id)
        return Response(serialize_session_payload(session))


class ExamAttemptListView(APIView):
    permission_classes = (IsAuthenticated,)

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
