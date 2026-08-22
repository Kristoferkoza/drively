from __future__ import annotations

from collections.abc import Iterable

from django.db import transaction
from django.utils import timezone

from apps.theory.constants import LICENSE_CATEGORY_CONFIG
from apps.theory.content_hash import build_question_content_hash
from apps.theory.importers.constants import TRANSLATION_COLUMN_HEADERS
from apps.theory.importers.dtos import ImportedTheoryQuestion, QuestionImportResult
from apps.theory.models import (
    CatalogReleaseStatus,
    LicenseCategory,
    Question,
    QuestionCatalogRelease,
    QuestionOption,
    QuestionOptionTranslation,
    QuestionTranslation,
)


def ensure_license_categories() -> None:
    for category in LICENSE_CATEGORY_CONFIG:
        LicenseCategory.objects.update_or_create(
            code=category["code"],
            defaults={
                "name": category["name"],
                "order": category["order"],
                "is_active": True,
            },
        )


def import_theory_questions(
    questions: Iterable[ImportedTheoryQuestion],
    *,
    release_version: str,
    source_file_name: str = "",
    deactivate_missing: bool = False,
    dry_run: bool = False,
) -> QuestionImportResult:
    if dry_run:
        return QuestionImportResult(
            created=0,
            updated=0,
            deactivated=0,
            skipped_rows=0,
            issues=[],
            translation_counts=dict.fromkeys(TRANSLATION_COLUMN_HEADERS, 0),
            release_version=release_version,
        )

    created = 0
    updated = 0
    imported_external_ids = []
    question_list = list(questions)
    translation_counts = dict.fromkeys(TRANSLATION_COLUMN_HEADERS, 0)

    with transaction.atomic():
        ensure_license_categories()

        for imported_question in question_list:
            imported_external_ids.append(imported_question.external_id)

            question, was_created = Question.objects.update_or_create(
                external_id=imported_question.external_id,
                defaults={
                    "scope": imported_question.scope,
                    "points": imported_question.points,
                    "category": imported_question.category,
                    "topic": "",
                    "text": imported_question.text,
                    "correct_answer": imported_question.correct_answer,
                    "explanation": "",
                    "is_active": True,
                    "media_type": imported_question.media_type,
                    "media_url": imported_question.media_url,
                    "media_mime_type": imported_question.media_mime_type,
                    "media_title": imported_question.media_title,
                    "media_alt": imported_question.media_alt,
                    "content_hash": build_question_content_hash(
                        text=imported_question.text,
                        correct_answer=imported_question.correct_answer,
                        explanation="",
                        points=imported_question.points,
                        scope=imported_question.scope,
                        category=imported_question.category,
                        media_url=imported_question.media_url,
                        options=imported_question.options,
                    ),
                },
            )
            question.license_categories.set(imported_question.license_categories)
            question.options.all().delete()
            QuestionOption.objects.bulk_create(
                QuestionOption(question=question, **option_data)
                for option_data in imported_question.options
            )

            options_by_key = {
                option.key: option for option in QuestionOption.objects.filter(question=question)
            }
            for language, content in imported_question.translations.items():
                QuestionTranslation.objects.update_or_create(
                    question=question,
                    language=language,
                    defaults={"text": content.text},
                )
                translation_counts[language] += 1
                for option_key, label in content.options.items():
                    option = options_by_key.get(option_key)
                    if option is None:
                        continue
                    QuestionOptionTranslation.objects.update_or_create(
                        option=option,
                        language=language,
                        defaults={"label": label},
                    )

            if was_created:
                created += 1
            else:
                updated += 1

        deactivated = 0
        if deactivate_missing:
            deactivated = Question.objects.exclude(external_id__in=imported_external_ids).update(
                is_active=False
            )

        # A release is published only once its questions are in, so a failed
        # import cannot leave a version that promises content nobody wrote.
        QuestionCatalogRelease.objects.exclude(version=release_version).filter(
            status=CatalogReleaseStatus.PUBLISHED
        ).update(status=CatalogReleaseStatus.SUPERSEDED)
        # The measured bundle size is deliberately not set here. Media URLs are
        # still empty at this point: sync_theory_question_media fills them in and
        # convert_theory_question_videos repoints them afterwards, so anything
        # measured now describes a catalog nobody will be served.
        # refresh_theory_catalog_release closes the sequence and sets it.
        QuestionCatalogRelease.objects.update_or_create(
            version=release_version,
            defaults={
                "source_file_name": source_file_name,
                "status": CatalogReleaseStatus.PUBLISHED,
                "question_count": len(question_list),
                "published_at": timezone.now(),
            },
        )

    return QuestionImportResult(
        created=created,
        updated=updated,
        deactivated=deactivated,
        skipped_rows=0,
        issues=[],
        translation_counts=translation_counts,
        release_version=release_version,
    )
