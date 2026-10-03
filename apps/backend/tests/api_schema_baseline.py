"""The operations that still do not describe themselves, generated from the real schema; a
removed entry gained a schema, an added one shipped undescribed. The response list should
reach zero; the request list keeps writes that genuinely take no body.
"""

OPERATIONS_WITHOUT_RESPONSE_SCHEMA = frozenset()

OPERATIONS_WITHOUT_REQUEST_BODY = frozenset(
    {
        "POST /api/v1/auth/notifications/read-all/",
        "POST /api/v1/auth/notifications/{notification_uuid}/read/",
        "POST /api/v1/driver-zone/posts/{post_uuid}/completed-material/",
        "POST /api/v1/driver-zone/posts/{post_uuid}/saved-material/",
        "POST /api/v1/payments/admin/seller-accounts/{seller_account_uuid}/approve/",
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
