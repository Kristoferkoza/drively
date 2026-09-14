from django.urls import path

from .api.catalog import (
    TheoryCatalogAttributionView,
    TheoryCatalogBundleView,
    TheoryCatalogManifestView,
)
from .api.categories import (
    TheoryCategoryListView,
    TheoryCategoryQuestionAnswerView,
    TheoryCategoryQuestionListView,
    TheoryLicenseCategoryListView,
)
from .api.exam_sessions import (
    ExamAttemptListView,
    ExamSessionAnswerView,
    ExamSessionCreateView,
    ExamSessionDetailView,
    ExamSessionFinishView,
    OfflineExamSessionUploadView,
)
from .api.guest_exams import (
    GuestExamSessionAnswerView,
    GuestExamSessionClaimView,
    GuestExamSessionCreateView,
    GuestExamSessionDetailView,
    GuestExamSessionFinishView,
)
from .api.practice import (
    QuestionListView,
    TheoryMistakeAnswerView,
    TheoryMistakeListView,
    TheoryQuickReviewAnswerView,
    TheoryQuickReviewListView,
    TheorySummaryView,
)

urlpatterns = [
    path(
        "public/catalog/",
        TheoryCatalogAttributionView.as_view(),
        name="theory-public-catalog-attribution",
    ),
    path(
        "public/exam-sessions/",
        GuestExamSessionCreateView.as_view(),
        name="theory-public-exam-session-create",
    ),
    path(
        "public/exam-sessions/claim/",
        GuestExamSessionClaimView.as_view(),
        name="theory-public-exam-session-claim",
    ),
    path(
        "public/exam-sessions/<uuid:session_id>/",
        GuestExamSessionDetailView.as_view(),
        name="theory-public-exam-session-detail",
    ),
    path(
        "public/exam-sessions/<uuid:session_id>/answers/",
        GuestExamSessionAnswerView.as_view(),
        name="theory-public-exam-session-answer",
    ),
    path(
        "public/exam-sessions/<uuid:session_id>/finish/",
        GuestExamSessionFinishView.as_view(),
        name="theory-public-exam-session-finish",
    ),
    path("summary/", TheorySummaryView.as_view(), name="theory-summary"),
    path(
        "license-categories/",
        TheoryLicenseCategoryListView.as_view(),
        name="theory-license-category-list",
    ),
    path("categories/", TheoryCategoryListView.as_view(), name="theory-category-list"),
    path(
        "categories/<slug:category_id>/questions/",
        TheoryCategoryQuestionListView.as_view(),
        name="theory-category-question-list",
    ),
    path(
        "categories/<slug:category_id>/questions/<slug:question_external_id>/answer/",
        TheoryCategoryQuestionAnswerView.as_view(),
        name="theory-category-question-answer",
    ),
    path("quick-review/", TheoryQuickReviewListView.as_view(), name="theory-quick-review-list"),
    path(
        "quick-review/<slug:question_external_id>/answer/",
        TheoryQuickReviewAnswerView.as_view(),
        name="theory-quick-review-answer",
    ),
    path("mistakes/", TheoryMistakeListView.as_view(), name="theory-mistake-list"),
    path(
        "mistakes/<slug:question_external_id>/answer/",
        TheoryMistakeAnswerView.as_view(),
        name="theory-mistake-answer",
    ),
    path("questions/", QuestionListView.as_view(), name="theory-question-list"),
    path(
        "catalog/manifest/",
        TheoryCatalogManifestView.as_view(),
        name="theory-catalog-manifest",
    ),
    path(
        "catalog/bundle/",
        TheoryCatalogBundleView.as_view(),
        name="theory-catalog-bundle",
    ),
    path("exam-sessions/", ExamSessionCreateView.as_view(), name="theory-exam-session-create"),
    path(
        "exam-sessions/offline/",
        OfflineExamSessionUploadView.as_view(),
        name="theory-exam-session-offline-upload",
    ),
    path(
        "exam-sessions/<uuid:session_id>/",
        ExamSessionDetailView.as_view(),
        name="theory-exam-session-detail",
    ),
    path(
        "exam-sessions/<uuid:session_id>/answers/",
        ExamSessionAnswerView.as_view(),
        name="theory-exam-session-answer",
    ),
    path(
        "exam-sessions/<uuid:session_id>/finish/",
        ExamSessionFinishView.as_view(),
        name="theory-exam-session-finish",
    ),
    path("exam-attempts/", ExamAttemptListView.as_view(), name="theory-exam-attempt-list"),
]
