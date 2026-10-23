import pytest
from django.contrib.auth import get_user_model
from django.urls import reverse
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode
from rest_framework.test import APIClient

from apps.users.emails import PASSWORD_RESET_TOKENS, SCHOOL_INVITATION_TOKENS
from tests.helpers.throttling import throttle_rate
from tests.helpers.users import create_user

pytestmark = pytest.mark.django_db

NEW_PASSWORD = {"newPassword": "NoweHaslo123!", "confirmPassword": "NoweHaslo123!"}


def _link(user, tokens=PASSWORD_RESET_TOKENS):
    return {
        "uid": urlsafe_base64_encode(force_bytes(user.pk)),
        "token": tokens.make_token(user),
    }


def _entered_by_a_school(email):
    # No password and no verified address: the account a school invitation is for.
    return get_user_model().objects.create_user(email=email, password=None)


def test_a_valid_reset_link_checks_out_and_still_sets_the_password():
    user = create_user(email="link-check@example.com", password="StareHaslo123!")
    client = APIClient()
    link = _link(user)

    checked = client.post(reverse("auth-password-reset-check"), link, format="json")
    confirmed = client.post(
        reverse("auth-password-reset-confirm"), {**link, **NEW_PASSWORD}, format="json"
    )

    assert checked.status_code == 204
    # Nothing about the account comes back, the address included.
    assert not checked.content
    assert confirmed.status_code == 204


def test_a_used_reset_link_fails_the_check():
    user = create_user(email="link-used@example.com", password="StareHaslo123!")
    client = APIClient()
    link = _link(user)
    client.post(reverse("auth-password-reset-confirm"), {**link, **NEW_PASSWORD}, format="json")

    checked = client.post(reverse("auth-password-reset-check"), link, format="json")

    assert checked.status_code == 400
    assert "invalid_token" in str(checked.data["codes"])
    assert "nieprawidłowy albo wygasł" in str(checked.data["token"])


def test_a_malformed_uid_and_a_wrong_token_get_the_same_answer():
    user = create_user(email="link-guess@example.com", password="StareHaslo123!")
    client = APIClient()
    link = _link(user)

    wrong_token = client.post(
        reverse("auth-password-reset-check"), {**link, "token": "zly-token"}, format="json"
    )
    bad_uid = client.post(
        reverse("auth-password-reset-check"), {**link, "uid": "MQ-nie"}, format="json"
    )

    assert wrong_token.status_code == bad_uid.status_code == 400
    assert wrong_token.data == bad_uid.data


def test_a_valid_invitation_link_checks_out_without_verifying_the_address():
    user = _entered_by_a_school("link-invited@example.com")

    checked = APIClient().post(
        reverse("auth-school-invitation-check"),
        _link(user, SCHOOL_INVITATION_TOKENS),
        format="json",
    )

    assert checked.status_code == 204
    user.refresh_from_db()
    assert user.email_verified_at is None


def test_an_invitation_link_for_an_account_in_use_fails_the_check():
    user = create_user(email="link-in-use@example.com", password="StareHaslo123!")

    checked = APIClient().post(
        reverse("auth-school-invitation-check"),
        _link(user, SCHOOL_INVITATION_TOKENS),
        format="json",
    )

    assert checked.status_code == 400
    assert "token_account_mismatch" in str(checked.data["codes"])


@throttle_rate("password_reset_confirm_uid", "2/min")
def test_the_check_and_the_confirm_share_one_budget_per_account():
    """Checking first must not add guesses: an attacker gets the same tries per account either way."""
    user = create_user(email="link-budget@example.com", password="StareHaslo123!")
    client = APIClient()
    link = _link(user)

    first = client.post(reverse("auth-password-reset-check"), link, format="json")
    second = client.post(reverse("auth-password-reset-check"), link, format="json")
    confirm = client.post(
        reverse("auth-password-reset-confirm"), {**link, **NEW_PASSWORD}, format="json"
    )

    assert (first.status_code, second.status_code) == (204, 204)
    assert confirm.status_code == 429


@throttle_rate("password_reset_confirm_uid", "2/min")
def test_two_spellings_of_one_account_share_its_budget():
    user = create_user(email="link-spelling@example.com", password="StareHaslo123!")
    client = APIClient()
    link = _link(user)
    # "01" reads as account 1, so a leading zero would otherwise be a fresh budget.
    respelled = {**link, "uid": urlsafe_base64_encode(force_bytes(f"0{user.pk}"))}

    first = client.post(reverse("auth-password-reset-check"), link, format="json")
    second = client.post(reverse("auth-password-reset-check"), respelled, format="json")
    third = client.post(reverse("auth-password-reset-check"), link, format="json")

    assert respelled["uid"] != link["uid"]
    assert (first.status_code, second.status_code, third.status_code) == (204, 204, 429)


@throttle_rate("password_reset_confirm", "2/min")
@throttle_rate("password_reset_confirm_uid", "1/min")
def test_an_unreadable_uid_is_held_only_by_the_address_limit():
    client = APIClient()
    unreadable = {"uid": "MQ-nie", "token": "zly-token"}

    answers = [
        client.post(reverse("auth-password-reset-check"), unreadable, format="json").status_code
        for _ in range(3)
    ]

    assert answers == [400, 400, 429]


@throttle_rate("password_reset_confirm_uid", "1/min")
def test_a_uid_of_no_account_is_counted_like_a_real_one():
    """Were only real accounts counted, a 429 would tell an attacker which numbers exist."""
    client = APIClient()
    nobody = {"uid": urlsafe_base64_encode(force_bytes(10**12)), "token": "zly-token"}

    answers = [
        client.post(reverse("auth-password-reset-check"), nobody, format="json").status_code
        for _ in range(2)
    ]

    assert answers == [400, 429]
