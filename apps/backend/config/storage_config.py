from django.core.exceptions import ImproperlyConfigured


def optional_env_value(value: str) -> str | None:
    return value or None


def build_s3_storage(env):
    if not env("AWS_STORAGE_BUCKET_NAME"):
        raise ImproperlyConfigured(
            "AWS_STORAGE_BUCKET_NAME is required when THEORY_MEDIA_STORAGE_BACKEND=s3."
        )

    return {
        "BACKEND": "storages.backends.s3.S3Storage",
        "OPTIONS": {
            "access_key": optional_env_value(env("AWS_ACCESS_KEY_ID")),
            "secret_key": optional_env_value(env("AWS_SECRET_ACCESS_KEY")),
            "bucket_name": env("AWS_STORAGE_BUCKET_NAME"),
            "region_name": optional_env_value(env("AWS_S3_REGION_NAME")),
            "endpoint_url": optional_env_value(env("AWS_S3_ENDPOINT_URL")),
            "custom_domain": optional_env_value(env("AWS_S3_CUSTOM_DOMAIN")),
            "querystring_auth": env("AWS_QUERYSTRING_AUTH"),
            "default_acl": None,
            "file_overwrite": True,
            "object_parameters": {
                "CacheControl": "public, max-age=31536000, immutable",
            },
        },
    }
