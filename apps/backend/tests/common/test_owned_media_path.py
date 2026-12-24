"""Only a URL our storage would give the owner's file may delete that file."""

from uuid import UUID

import pytest
from django.core.files.base import ContentFile
from django.core.files.storage import default_storage
from django.db import transaction
from django.test import override_settings

from apps.common.image_uploads import (
    PROFILE_AVATAR_UPLOAD,
    delete_owned_media_url,
    get_owned_storage_path,
)

FOLDER = PROFILE_AVATAR_UPLOAD.folder
OWNER = UUID("00000000-0000-0000-0000-000000000001")
OTHER = UUID("00000000-0000-0000-0000-000000000002")
OWN_PATH = f"{FOLDER}/{OWNER}/abc-512x512.webp"


def owned(value, owner=OWNER):
    return get_owned_storage_path(value, allowed_folder=FOLDER, owner_uuid=owner)


@override_settings(ALLOWED_HOSTS=["api.drively.example"])
@pytest.mark.parametrize(
    "value",
    [
        f"https://api.drively.example/media/{OWN_PATH}",
        f"/media/{OWN_PATH}",
    ],
    ids=["api-host", "relative"],
)
def test_the_owners_own_upload_is_owned(value):
    assert owned(value) == OWN_PATH


@override_settings(ALLOWED_HOSTS=["api.drively.example"])
@pytest.mark.parametrize(
    "value",
    [
        "",
        f"https://lh3.googleusercontent.com/media/{OWN_PATH}",
        f"https://api.drively.example/static/copy/media/{OWN_PATH}",
        f"https://api.drively.example/{OWN_PATH}",
        f"https://api.drively.example/media/{FOLDER}/{OTHER}/abc-512x512.webp",
        f"https://api.drively.example/media/{FOLDER}/{OWNER}/../{OTHER}/abc-512x512.webp",
        f"https://api.drively.example/media/{FOLDER}/{OWNER}/..",
        f"https://api.drively.example/media/{FOLDER}/{OWNER}/nested/abc-512x512.webp",
        f"https://api.drively.example/media/{FOLDER}/{OWNER}/%2e%2e%2F{OTHER}%2Fabc-512x512.webp",
        f"https://api.drively.example/media/{FOLDER}/{OWNER}/..%5C{OTHER}%5Cabc-512x512.webp",
        f"//evil.example/media/{OWN_PATH}",
    ],
    ids=[
        "empty",
        "foreign-host",
        "folder-mid-path",
        "outside-media-url",
        "other-owner",
        "dot-dot-to-other-owner",
        "dot-dot-as-file",
        "nested",
        "encoded-dot-dot",
        "encoded-backslash",
        "scheme-relative-foreign-host",
    ],
)
def test_anything_else_is_not_owned(value):
    assert owned(value) is None


@override_settings(
    STORAGES={
        "default": {
            "BACKEND": "storages.backends.s3.S3Storage",
            "OPTIONS": {
                "bucket_name": "drively-media",
                "custom_domain": "media.drively.example",
                "querystring_auth": False,
            },
        },
        "staticfiles": {"BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage"},
    },
    ALLOWED_HOSTS=["api.drively.example"],
)
def test_a_storage_on_its_own_domain_owns_only_that_domain():
    assert owned(f"https://media.drively.example/{OWN_PATH}") == OWN_PATH
    assert owned(f"https://api.drively.example/{OWN_PATH}") is None
    assert owned(f"https://api.drively.example/media/{OWN_PATH}") is None


@pytest.fixture
def own_file(settings, tmp_path):
    settings.MEDIA_ROOT = tmp_path
    settings.ALLOWED_HOSTS = ["api.drively.example"]
    assert default_storage.save(OWN_PATH, ContentFile(b"avatar")) == OWN_PATH
    return OWN_PATH


@pytest.mark.django_db
@pytest.mark.parametrize(
    "value",
    [
        f"https://lh3.googleusercontent.com/media/{OWN_PATH}",
        f"https://api.drively.example/static/copy/media/{OWN_PATH}",
    ],
    ids=["foreign-host", "folder-mid-path"],
)
def test_deleting_a_url_that_is_not_ours_keeps_the_file(
    own_file, value, django_capture_on_commit_callbacks
):
    with django_capture_on_commit_callbacks(execute=True):
        delete_owned_media_url(value, allowed_folder=FOLDER, owner_uuid=OWNER)

    assert default_storage.exists(own_file)


@pytest.mark.django_db
def test_deleting_the_owners_url_removes_the_file_once_committed(
    own_file, django_capture_on_commit_callbacks
):
    with django_capture_on_commit_callbacks(execute=True):
        delete_owned_media_url(
            f"https://api.drively.example/media/{own_file}", allowed_folder=FOLDER, owner_uuid=OWNER
        )
        assert default_storage.exists(own_file)

    assert not default_storage.exists(own_file)


def _delete_then_fail(url):
    with transaction.atomic():
        delete_owned_media_url(url, allowed_folder=FOLDER, owner_uuid=OWNER)
        raise RuntimeError("the save failed")


@pytest.mark.django_db
def test_a_rolled_back_change_keeps_the_file(own_file, django_capture_on_commit_callbacks):
    with django_capture_on_commit_callbacks(execute=True), pytest.raises(RuntimeError):
        _delete_then_fail(f"https://api.drively.example/media/{own_file}")

    assert default_storage.exists(own_file)
