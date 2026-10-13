from apps.schools.presenters.users import format_person_with_role


def test_a_person_in_a_sentence_takes_the_colon_form_and_is_never_declined():
    assert format_person_with_role("instruktor", "Anna Nowak") == "instruktor: Anna Nowak"
