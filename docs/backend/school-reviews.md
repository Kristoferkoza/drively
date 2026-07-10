# School review workflow

This document summarizes the end-to-end review workflow across the student area, public school profile and school work panel.

## Student area

Students create reviews from `/moje-kursy/[uuid]`. A course is reviewable when it belongs to the current user and at least one practical unit was completed or the course is already inactive/completed.

Each course enrollment can have exactly one review. A submitted review is linked to the `CourseEnrollment`, the student user and the reviewed school. It is published immediately with `PUBLIC` status.

## Review visibility

School staff view reviews from `/szkoly/[uuid]/opinie`, but the page is intentionally read-only. Schools cannot publish or hide reviews, because that would allow negative reviews to be suppressed.

`HIDDEN` remains available in the data model for a future administrator-only moderation/reporting flow, for example after a review is reported and confirmed as abusive.

## Public visibility

Only `PUBLIC` reviews are used by public school details, public review previews and public average-rating summaries. `PENDING` and `HIDDEN` reviews remain visible in the school work panel as read-only records for transparency and future admin moderation.

## API references

See [School reviews](reviews.md) for endpoint details, payloads and maintenance rules.
