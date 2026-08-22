import pytest
from django.core.management import call_command
from django.test import override_settings

from apps.theory.media_urls import build_question_media_url
from apps.theory.models import Question


class TestBuildQuestionMediaUrl:
    """The address of a question's picture or clip.

    Both regressions pinned here shipped and neither was visible from the
    Python side: the file existed, the row existed, and only the string joining
    them was wrong.
    """

    @override_settings(THEORY_MEDIA_BASE_URL="")
    def test_builds_a_root_relative_path_when_no_base_is_configured(self):
        # It used to return "" here, so 1711 imported questions declared an
        # image and carried no address for it.
        assert build_question_media_url("sign.jpg") == "/media/theory/questions/sign.jpg"

    @override_settings(THEORY_MEDIA_BASE_URL="")
    def test_never_starts_with_a_double_slash(self):
        # `//media/...` is protocol-relative: the browser resolves it to a host
        # named `media` and 1274 videos pointed at nothing. MEDIA_URL already
        # carries its leading slash at runtime, so only the joining may add one.
        url = build_question_media_url("clip.mp4")

        assert url.startswith("/")
        assert not url.startswith("//")

    @override_settings(THEORY_MEDIA_BASE_URL="https://cdn.example.com/theory/")
    def test_prefers_an_explicit_base_and_drops_its_trailing_slash(self):
        assert build_question_media_url("clip.mp4") == "https://cdn.example.com/theory/clip.mp4"

    @override_settings(THEORY_MEDIA_BASE_URL="")
    def test_quotes_a_filename_with_spaces(self):
        assert build_question_media_url("znak ostrzegawczy.jpg").endswith("znak%20ostrzegawczy.jpg")

    @override_settings(THEORY_MEDIA_BASE_URL="https://cdn.example.com/theory")
    def test_an_argument_wins_over_the_setting(self):
        assert build_question_media_url("clip.mp4", "https://other.example/x") == (
            "https://other.example/x/clip.mp4"
        )

    def test_returns_empty_for_a_missing_filename(self):
        assert build_question_media_url("") == ""


@pytest.mark.django_db
def test_media_sync_records_the_file_size(tmp_path, settings):
    """The download screen cannot promise megabytes nobody measured.

    The sync command already opens every file, so this is the one place where
    the size is known without a second pass over 3.9 GB of media.
    """
    settings.MEDIA_ROOT = str(tmp_path / "storage")
    source = tmp_path / "source"
    source.mkdir()
    (source / "sample.jpg").write_bytes(b"x" * 2048)
    question = Question.objects.create(
        external_id="media-size-1",
        scope="basic",
        points=1,
        text="Pytanie z materiałem",
        correct_answer="YES",
        media_type="image",
        media_title="sample.jpg",
    )

    call_command("sync_theory_question_media", str(source))

    question.refresh_from_db()
    assert question.media_bytes == 2048
