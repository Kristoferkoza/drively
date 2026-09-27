"""Throttle rates per scope, before the environment multiplier in `throttle_scaling.py`."""

THROTTLE_RATES = {
    "anon": "100/day",
    # A burst ceiling, not a daily quota: what this bucket defends against is
    # a runaway client, which is a question about pace. Credential stuffing
    # and scraping are covered by the per-action scopes below. A panel view
    # spends 5 to 15 requests, so 300/min is roughly 40 page views a minute
    # and out of human reach, while a daily quota ran out before lunch.
    # See docs/development/rate-limiting.md.
    "user": "300/min",
    # Public catalogue reads carry their own budget. The rate is aggregate
    # per source address, and this is the one bucket where every visitor
    # still shares the web server's: these reads are cached for an hour
    # (`publicQuery`, `next: { revalidate }`), and an address on the request
    # would split that cache into one entry per reader. So it has to fit a
    # whole site's reading.
    "public_discovery": "1200/hour",
    # Funnel beacons write, reads do not, and a beacon storm must not be able
    # to close the catalogue - which is exactly what one shared bucket did.
    "funnel_beacon": "600/hour",
    # Shares the SSR problem above, so the per-address bucket is a volume
    # backstop only. What stops one person flooding the inbox is
    # support_report_email, keyed on the reporter's contact address.
    "support_report": "300/hour",
    "support_report_email": "3/hour",
    # L26-DZ-06: drafts filed by the source watcher. Generous for an agent
    # that reports a handful of legal changes a day, tight enough that a
    # loop cannot fill the moderation queue faster than a human empties it.
    "editorial_ingest": "60/hour",
    # QA-97: the bulk export builds the whole result in one request and
    # measured at p50 763 ms over a full roster, five times the student list
    # on the same data. Under the global 300/min one account could order
    # about five minutes of server work per minute of clock; the office runs
    # this a few times a day. See docs/development/rate-limiting.md.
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
    "token_refresh": "120/min",
    "password_reset": "5/min",
    "password_reset_email": "3/hour",
    "password_reset_confirm": "10/min",
    "password_reset_confirm_uid": "10/min",
    # PANEL-03: every send is a fresh sign-in link into somebody's account,
    # posted to their inbox by a member of staff. The global bucket would
    # let a compromised office account fire hundreds a minute, which is a
    # mail bomb at the learner and a burnt sender reputation for everyone.
    "school_student_invitation": "10/hour",
    "email_verify": "5/min",
    "email_verify_confirm": "10/min",
    "oauth": "30/min",
    # L26-OPER-04: the access request reads across every app, so it is
    # rate limited per account. Two a day covers asking again after losing
    # the first file.
    "account_data_export": "2/day",
    # One change per 12h punished the ordinary mistake this limit is not
    # aimed at: picking the wrong file. Five a day still bounds the churn.
    # There is no delete scope on purpose: removing an avatar creates no
    # file and costs no moderation, and the upload limit already bounds the
    # delete-then-upload cycle.
    "profile_avatar_upload": "5/24h",
    "school_cover_upload": "1/12h",
    "school_cover_delete": "3/12h",
    "school_logo_upload": "1/12h",
    "school_logo_delete": "3/12h",
    # SUPPLY-01: anonymous B2B interest form. Generous enough that a school
    # retrying after a typo never hits it, tight enough that the funnel
    # cannot be flooded from one address.
    "school_lead_create": "10/hour",
    # MKT-01: anonymous learner inquiry. Higher than the B2B form because
    # one person legitimately writes to several schools in one sitting -
    # that is the comparison the marketplace exists for.
    "student_lead_create": "20/hour",
    "guest_exam_create": "5/day",
    "guest_exam_answer": "160/hour",
    "guest_exam_read": "240/hour",
    "guest_exam_claim": "20/day",
    # QA-STORE-005: reporting a review or a chat message. Shared across every
    # report surface (one account, one budget), generous enough that nobody
    # legitimately reporting a handful of items in a session ever sees it,
    # tight enough that an account cannot flood the moderator's queue.
    "content_report": "20/hour",
}
