import pytest

from apps.theory.models import TheoryPracticeAnswer
from tests.helpers.api import authenticated_client
from tests.helpers.theory import get_wrong_option_key, grant_theory_access

pytestmark = pytest.mark.django_db


def answer_wrongly(user, question):
    return TheoryPracticeAnswer.objects.create(
        user=user,
        question=question,
        selected_answer=get_wrong_option_key(question),
        is_correct=False,
    )


def withdraw(question):
    question.is_active = False
    question.save(update_fields=["is_active"])


def test_a_withdrawn_question_leaves_the_mistakes_list(user, seeded_questions):
    """A question nobody will be asked again is not a mistake worth repeating."""
    grant_theory_access(user)
    question = seeded_questions.prefetch_related("options").first()
    answer_wrongly(user, question)
    client = authenticated_client(user)

    before = client.get("/api/v1/theory/mistakes/?license_category=B")
    assert question.external_id in [item["sourceQuestionId"] for item in before.data]

    withdraw(question)

    after = client.get("/api/v1/theory/mistakes/?license_category=B")
    assert question.external_id not in [item["sourceQuestionId"] for item in after.data]


def test_a_withdrawn_question_leaves_the_progress_count(user, seeded_questions):
    """Otherwise the catalog shrinks under the learner and progress passes 100%."""
    grant_theory_access(user)
    question = seeded_questions.prefetch_related("options").first()
    answer_wrongly(user, question)
    client = authenticated_client(user)

    before = client.get("/api/v1/theory/summary/?license_category=B")
    answered_before = before.data["answeredQuestions"]

    withdraw(question)

    after = client.get("/api/v1/theory/summary/?license_category=B")
    assert after.data["answeredQuestions"] == max(0, answered_before - 1)
    assert after.data["answeredQuestions"] <= after.data["totalQuestions"]


def test_a_withdrawn_question_leaves_the_mistakes_counter(user, seeded_questions):
    grant_theory_access(user)
    question = seeded_questions.prefetch_related("options").first()
    answer_wrongly(user, question)
    client = authenticated_client(user)

    before = client.get("/api/v1/theory/summary/?license_category=B")
    withdraw(question)
    after = client.get("/api/v1/theory/summary/?license_category=B")

    assert after.data["mistakesCount"] == before.data["mistakesCount"] - 1
