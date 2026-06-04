from dataclasses import dataclass
from typing import Any

from apps.theory.models import Question


class ExamSessionError(Exception):
    """Base exception for exam session domain errors."""


class NotEnoughQuestionsError(ExamSessionError):
    """Raised when the question bank cannot satisfy the exam blueprint."""


class StaleQuestionError(ExamSessionError):
    """Raised when the submitted question id does not match the current question."""


class InvalidAnswerError(ExamSessionError):
    """Raised when the submitted answer is not allowed for the current question."""


@dataclass(frozen=True)
class QuestionTiming:
    read_seconds: int
    answer_seconds: int

    @property
    def total_seconds(self) -> int:
        return self.read_seconds + self.answer_seconds


@dataclass(frozen=True)
class TheoryAnswerEvent:
    source_id: str
    question: Question
    selected_answer: str | None
    is_correct: bool
    timed_out: bool
    answered_at: Any
