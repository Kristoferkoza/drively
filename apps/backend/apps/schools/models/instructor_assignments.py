from django.conf import settings
from django.db import models

from apps.common.models import TimeStampedModel, UuidModel

from .choices import (
    CourseInstructorAssignmentHistoryAction,
    InstructorAssignmentProposalReason,
    InstructorAssignmentProposalStatus,
)
from .enrollments import CourseEnrollment


class InstructorAssignmentProposal(UuidModel, TimeStampedModel):
    enrollment = models.ForeignKey(
        CourseEnrollment,
        related_name="instructor_assignment_proposals",
        on_delete=models.CASCADE,
    )
    school = models.ForeignKey(
        "schools.DrivingSchool",
        related_name="instructor_assignment_proposals",
        on_delete=models.CASCADE,
    )
    proposed_instructor = models.ForeignKey(
        "schools.SchoolStaffMembership",
        related_name="proposed_instructor_assignments",
        on_delete=models.CASCADE,
    )
    previous_preferred_instructor = models.ForeignKey(
        "schools.SchoolStaffMembership",
        related_name="assignment_proposals_as_previous_preference",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    previous_assigned_instructor = models.ForeignKey(
        "schools.SchoolStaffMembership",
        related_name="assignment_proposals_as_previous_assignment",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="created_instructor_assignment_proposals",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    status = models.CharField(
        max_length=20,
        choices=InstructorAssignmentProposalStatus.choices,
        default=InstructorAssignmentProposalStatus.PENDING,
    )
    reason = models.CharField(
        max_length=32,
        choices=InstructorAssignmentProposalReason.choices,
        default=InstructorAssignmentProposalReason.LONG_WAIT,
    )
    message = models.TextField(blank=True)
    response_note = models.TextField(blank=True)
    expires_at = models.DateTimeField()
    responded_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ("-created_at", "-id")
        constraints = [
            models.UniqueConstraint(
                fields=("enrollment",),
                condition=models.Q(status=InstructorAssignmentProposalStatus.PENDING),
                name="unique_pending_instr_proposal",
            ),
        ]
        indexes = [
            models.Index(
                fields=("enrollment", "status", "-created_at"),
                name="instr_prop_enroll_status_idx",
            ),
            models.Index(
                fields=("school", "status", "expires_at"),
                name="instr_prop_school_status_idx",
            ),
            models.Index(
                fields=("proposed_instructor", "status"),
                name="instr_prop_instructor_idx",
            ),
        ]

    def __str__(self) -> str:
        return f"Instructor proposal {self.status} for {self.enrollment}"


class CourseInstructorAssignmentHistory(UuidModel):
    enrollment = models.ForeignKey(
        CourseEnrollment,
        related_name="instructor_assignment_history",
        on_delete=models.CASCADE,
    )
    school = models.ForeignKey(
        "schools.DrivingSchool",
        related_name="instructor_assignment_history",
        on_delete=models.CASCADE,
    )
    previous_instructor = models.ForeignKey(
        "schools.SchoolStaffMembership",
        related_name="previous_instructor_assignment_history",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    assigned_instructor = models.ForeignKey(
        "schools.SchoolStaffMembership",
        related_name="new_instructor_assignment_history",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    changed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="changed_course_instructor_assignments",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    action = models.CharField(
        max_length=20,
        choices=CourseInstructorAssignmentHistoryAction.choices,
    )
    note = models.CharField(max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-created_at", "-id")
        indexes = [
            models.Index(
                fields=("enrollment", "-created_at"),
                name="course_instr_hist_enroll_idx",
            ),
            models.Index(
                fields=("school", "-created_at"),
                name="course_instr_hist_school_idx",
            ),
        ]

    def __str__(self) -> str:
        return f"Instructor assignment {self.action} for {self.enrollment}"
