from django.contrib import admin

from .models import (
    ExamAnswer,
    ExamSession,
    ExamSessionQuestion,
    LicenseCategory,
    Question,
    QuestionLicenseCategory,
    QuestionOption,
    TheoryPracticeAnswer,
)


class QuestionOptionInline(admin.TabularInline):
    model = QuestionOption
    extra = 0


class QuestionLicenseCategoryInline(admin.TabularInline):
    model = QuestionLicenseCategory
    extra = 0


@admin.register(LicenseCategory)
class LicenseCategoryAdmin(admin.ModelAdmin):
    list_display = ("code", "name", "order", "is_active", "updated_at")
    list_filter = ("is_active",)
    search_fields = ("code", "name")
    readonly_fields = ("created_at", "updated_at")


@admin.register(Question)
class QuestionAdmin(admin.ModelAdmin):
    list_display = (
        "external_id",
        "category",
        "topic",
        "scope",
        "points",
        "correct_answer",
        "is_active",
        "updated_at",
    )
    list_filter = ("category", "scope", "points", "is_active")
    search_fields = ("external_id", "text", "topic")
    inlines = (QuestionLicenseCategoryInline, QuestionOptionInline)


class ExamSessionQuestionInline(admin.TabularInline):
    model = ExamSessionQuestion
    extra = 0
    readonly_fields = (
        "id",
        "question",
        "order",
        "snapshot_external_id",
        "snapshot_points",
        "snapshot_correct_answer",
    )
    can_delete = False
    max_num = 0


class ExamAnswerInline(admin.TabularInline):
    model = ExamAnswer
    extra = 0
    readonly_fields = (
        "session_question",
        "selected_answer",
        "is_correct",
        "awarded_points",
        "timed_out",
        "answered_at",
    )
    can_delete = False
    max_num = 0


@admin.register(ExamSession)
class ExamSessionAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "user",
        "access_mode",
        "license_category",
        "status",
        "started_at",
        "finished_at",
        "current_index",
    )
    list_filter = ("access_mode", "license_category", "status", "started_at")
    search_fields = ("id", "user__email", "guest_key_hash")
    readonly_fields = ("id", "status", "created_at", "updated_at", "free_attempt")
    inlines = (ExamSessionQuestionInline, ExamAnswerInline)


@admin.register(ExamSessionQuestion)
class ExamSessionQuestionAdmin(admin.ModelAdmin):
    list_display = ("id", "session", "order", "snapshot_external_id", "snapshot_points")
    list_filter = ("snapshot_scope", "snapshot_points")
    search_fields = ("id", "snapshot_external_id", "snapshot_text")


@admin.register(ExamAnswer)
class ExamAnswerAdmin(admin.ModelAdmin):
    list_display = (
        "session",
        "session_question",
        "selected_answer",
        "is_correct",
        "awarded_points",
        "timed_out",
    )
    list_filter = ("is_correct", "timed_out")
    search_fields = ("session__id", "session_question__snapshot_external_id")


@admin.register(TheoryPracticeAnswer)
class TheoryPracticeAnswerAdmin(admin.ModelAdmin):
    list_display = ("user", "question", "selected_answer", "is_correct", "answered_at")
    list_filter = ("is_correct", "answered_at")
    search_fields = ("user__email", "question__external_id", "question__text")
    readonly_fields = ("answered_at",)
