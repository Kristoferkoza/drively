from django.urls import path

from .views import (
    ExamAttemptListView,
    ExamSessionAnswerView,
    ExamSessionCreateView,
    ExamSessionDetailView,
    ExamSessionFinishView,
    QuestionListView,
    TheoryMistakeAnswerView,
    TheoryMistakeListView,
    TheorySummaryView,
)

urlpatterns = [
    path("summary/", TheorySummaryView.as_view(), name="theory-summary"),
    path("mistakes/", TheoryMistakeListView.as_view(), name="theory-mistake-list"),
    path(
        "mistakes/<slug:question_external_id>/answer/",
        TheoryMistakeAnswerView.as_view(),
        name="theory-mistake-answer",
    ),
    path("questions/", QuestionListView.as_view(), name="theory-question-list"),
    path("exam-sessions/", ExamSessionCreateView.as_view(), name="theory-exam-session-create"),
    path("exam-sessions/<uuid:session_id>/", ExamSessionDetailView.as_view(), name="theory-exam-session-detail"),
    path("exam-sessions/<uuid:session_id>/answers/", ExamSessionAnswerView.as_view(), name="theory-exam-session-answer"),
    path("exam-sessions/<uuid:session_id>/finish/", ExamSessionFinishView.as_view(), name="theory-exam-session-finish"),
    path("exam-attempts/", ExamAttemptListView.as_view(), name="theory-exam-attempt-list"),
]
