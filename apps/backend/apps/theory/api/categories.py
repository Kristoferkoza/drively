from django.http import Http404
from drf_spectacular.utils import extend_schema
from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.views import APIView

from ..constants import (
    THEORY_CATEGORY_IDS,
)
from ..models import Question
from ..response_serializers import (
    TheoryCategorySerializer,
    TheoryLicenseCategorySerializer,
    TheoryPracticeAnswerResultSerializer,
)
from ..serializers import (
    QuestionListSerializer,
    SubmitMistakeAnswerSerializer,
)
from ..services import (
    InvalidAnswerError,
    get_category_practice_questions,
    get_license_categories,
    get_theory_categories,
    submit_theory_practice_answer,
)
from .access import ensure_theory_paid_access, get_license_category_code, resolve_language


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
