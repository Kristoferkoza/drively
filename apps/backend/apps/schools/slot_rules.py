"""What a bookable slot may look like, in one place (L26-HYG-02).

The allowed lengths were written three times under two names
(`SLOT_DURATION_CHOICES` twice, `SLOT_GENERATION_DURATIONS` once) and the
generation window twice. Worse, `serializers/calendar.py` defined
`SLOT_GENERATION_MAX_RANGE_DAYS = 31` and then compared against a literal
`timedelta(days=31)` twenty lines below, so the constant it had just written was
already being ignored in its own file.

Numbers that describe one product rule belong to one name. Somebody shortening
the window to fourteen days would otherwise have to find four places and would
find three.
"""

SLOT_DURATION_CHOICES = (60, 90, 120)

SLOT_GENERATION_MAX_RANGE_DAYS = 31
