"""Throttle rates per scope, before the environment multiplier in `throttle_scaling.py`."""

THROTTLE_RATES = {
    "anon": "100/day",
    # A burst ceiling against a runaway client, not a daily quota: a panel view spends 5 to 15
    # requests, so 300/min is out of human reach; stuffing and scraping have their own scopes
    # below (docs/development/rate-limiting.md).
    "user": "300/min",
    # Public catalogue reads share the web server's address: they are cached for an hour, and
    # a per-reader address would split that cache, so the budget fits a whole site's reading.
    "public_discovery": "1200/hour",
    # Funnel beacons write, reads do not, and a beacon storm must not be able
    # to close the catalogue - which is exactly what one shared bucket did.
    "funnel_beacon": "600/hour",
    # Shares the SSR problem above, so the per-address bucket is a volume
    # backstop only. What stops one person flooding the inbox is
    # support_report_email, keyed on the reporter's contact address.
    "support_report": "300/hour",
    "support_report_email": "3/hour",
    # Drafts filed by the source watcher. Generous for an agent
    # that reports a handful of legal changes a day, tight enough that a
    # loop cannot fill the moderation queue faster than a human empties it.
    "editorial_ingest": "60/hour",
    # The bulk export builds the whole result in one request (p50 763 ms over a full roster),
    # and the office runs it a few times a day (docs/development/rate-limiting.md).
    "document_bulk_export": "30/hour",
    # The download behind it prints up to ten courses in the web process,
    # about 45 s a request. Twelve an hour still hands over a hundred courses.
    "document_bulk_download": "12/hour",
    # Auth endpoints use dedicated scopes so one of them cannot exhaust the
    # budget of the others, plus per-account (e-mail) limits on the actions
    # that are brute-forced or abused against a specific account.
    "login": "10/min",
    "login_email": "5/min",
    "register": "5/min",
    "register_email": "3/hour",
    "token_refresh": "120/min",
    "password_reset": "5/min",
    "password_reset_email": "3/hour",
    "password_reset_confirm": "10/min",
    "password_reset_confirm_uid": "10/min",
    # Changing the password and deleting the account both check the current one, so they share
    # one budget per account: forgiving for typos, too slow to guess through with a stolen session.
    "current_password_check": "10/hour",
    # Every send is a fresh sign-in link into somebody's account; the global bucket would let a
    # compromised office account mail-bomb a learner and burn the sender reputation.
    "school_student_invitation": "10/hour",
    "email_verify": "5/min",
    "email_verify_email": "3/hour",
    "email_verify_confirm": "10/min",
    "email_verify_confirm_uid": "10/min",
    "oauth": "30/min",
    # The access request reads across every app, so it is
    # rate limited per account. Two a day covers asking again after losing
    # the first file.
    "account_data_export": "2/day",
    # Five a day forgives picking the wrong file and still bounds the churn. No delete scope:
    # removing an avatar costs nothing, and the upload limit bounds delete-then-upload.
    "profile_avatar_upload": "5/24h",
    "school_cover_upload": "1/12h",
    "school_cover_delete": "3/12h",
    "school_logo_upload": "1/12h",
    "school_logo_delete": "3/12h",
    # Anonymous B2B interest form. Generous enough that a school
    # retrying after a typo never hits it, tight enough that the funnel
    # cannot be flooded from one address.
    "school_lead_create": "10/hour",
    # Anonymous learner inquiry. Higher than the B2B form because
    # one person legitimately writes to several schools in one sitting -
    # that is the comparison the marketplace exists for.
    "student_lead_create": "20/hour",
    "guest_exam_create": "5/day",
    "guest_exam_answer": "160/hour",
    "guest_exam_read": "240/hour",
    "guest_exam_claim": "20/day",
    # Reporting a review or a chat message, one budget per account across every surface:
    # invisible to honest reporting, too tight to flood the moderator's queue.
    "content_report": "20/hour",
}
