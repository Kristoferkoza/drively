"""L26-KON-02: the operations that still do not describe themselves.

Generated from the schema the backend actually produces, and allowed to get
shorter and nothing else. An entry removed is an operation that gained a schema;
an entry added is a contract that shipped undescribed.

Where it started (2026-08-01 audit, reproduced exactly): 352 operations, 273
without a response schema, 129 of 158 writes without a request body.
`POST /schools/public/funnel-events/` declared "No response body" and returned
201 with one; `GET /dashboard/nav/` declared the same and returned four fields.

**The two lists are not the same promise.** The response list is meant to reach
zero: an operation that answers with a body and does not say so is a contract no
client can check. The request list is a ratchet only. A write that genuinely
takes no body (marking one notification as read) produces exactly the same
schema as one nobody annotated, so those entries stay here on purpose and the
list is not expected to empty.

**Both numbers moved on 2026-08-11.** Cutting the Driver Zone down to its final
shape (L26-DZ-11) removed job offer and moderation routes, and two of them were
still listed here, which read as "these gained a schema" to the test that guards
the lists. The count in the paragraph above is where the audit started and stays
as history; the floor the test enforces lives in the test.
"""

OPERATIONS_WITHOUT_RESPONSE_SCHEMA = frozenset()

OPERATIONS_WITHOUT_REQUEST_BODY = frozenset(
    {
        "POST /api/v1/auth/notifications/read-all/",
        "POST /api/v1/auth/notifications/{notification_uuid}/read/",
        "POST /api/v1/driver-zone/posts/{post_uuid}/completed-material/",
        "POST /api/v1/driver-zone/posts/{post_uuid}/saved-material/",
        "POST /api/v1/payments/checkout-sessions/{session_uuid}/complaints/{complaint_uuid}/cancel/",
        "POST /api/v1/schools/admin/course-offers/{offer_uuid}/verification/",
        "POST /api/v1/schools/memberships/{school_uuid}/availability/date-exceptions/",
        "POST /api/v1/schools/memberships/{school_uuid}/availability/instructors/{instructor_uuid}/date-exceptions/",
        "POST /api/v1/schools/memberships/{school_uuid}/availability/me/date-exceptions/",
        "POST /api/v1/schools/memberships/{school_uuid}/candidate-profiles/{profile_uuid}/{action}/",
        "POST /api/v1/schools/memberships/{school_uuid}/course-offers/{offer_uuid}/deactivate/",
        "POST /api/v1/schools/memberships/{school_uuid}/join-requests/{request_uuid}/reject/",
        "POST /api/v1/schools/memberships/{school_uuid}/lessons/{lesson_uuid}/documentation/lock/",
        "POST /api/v1/schools/memberships/{school_uuid}/services/{service_uuid}/deactivate/",
        "POST /api/v1/schools/memberships/{school_uuid}/settings/join-code/rotate/",
        "POST /api/v1/schools/memberships/{school_uuid}/students/{enrollment_uuid}/chat/read/",
        "POST /api/v1/schools/memberships/{school_uuid}/students/{enrollment_uuid}/completion-certificate/",
        "POST /api/v1/schools/memberships/{school_uuid}/students/{enrollment_uuid}/exams/{exam_uuid}/sheet/",
        "POST /api/v1/schools/memberships/{school_uuid}/students/{enrollment_uuid}/installments/{installment_uuid}/payment/",
        "POST /api/v1/schools/memberships/{school_uuid}/students/{enrollment_uuid}/invitation/",
        "POST /api/v1/schools/memberships/{school_uuid}/vehicles/{vehicle_uuid}/deactivate/",
        "POST /api/v1/schools/my-courses/{course_uuid}/chat/read/",
        "POST /api/v1/schools/my-courses/{course_uuid}/lessons/{lesson_uuid}/signature/",
        "POST /api/v1/theory/exam-sessions/{session_id}/finish/",
        "POST /api/v1/theory/public/exam-sessions/claim/",
        "POST /api/v1/theory/public/exam-sessions/{session_id}/finish/",
    }
)
