from django.http import Http404
from drf_spectacular.utils import extend_schema
from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.views import APIView

from ..constants import THEORY_CATEGORY_IDS
from ..models import Question
from ..response_serializers import (
    TheoryPracticeAnswerResultSerializer,
    TheoryPracticeQuestionSerializer,
    TheorySummarySerializer,
)
from ..selectors import (
    get_practice_questions,
)
from ..serializers import (
    QuestionListSerializer,
    SubmitMistakeAnswerSerializer,
)
from ..services import (
    get_quick_review_questions,
    get_theory_mistakes,
    get_theory_summary,
    submit_theory_practice_answer,
)
from .access import ensure_theory_paid_access, get_license_category_code, resolve_language


class PaidQuestionListView(generics.ListAPIView):
    """A question list behind the paywall, localized when the client asks."""

    serializer_class = QuestionListSerializer

    def list(self, request, *args, **kwargs):
        ensure_theory_paid_access(request)
        return super().list(request, *args, **kwargs)

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context["language"] = resolve_language(self.request)
        return context


@extend_schema(
    request=SubmitMistakeAnswerSerializer,
    responses={201: TheoryPracticeAnswerResultSerializer},
)
class TheoryPracticeAnswerView(APIView):
    """One practice answer, from a category, the quick review or the mistakes list."""

    def post(self, request, question_external_id, category_id=None):
        ensure_theory_paid_access(request)
        if category_id is not None and category_id not in THEORY_CATEGORY_IDS:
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


class QuestionListView(PaidQuestionListView):

    def get_queryset(self):
        return get_practice_questions(get_license_category_code(self.request))
