export const BOOKABLE_SLOT_GENERATION_STALE_PREVIEW_DESCRIPTION =
    'Odśwież podgląd generatora, sprawdź propozycje i zapisz je ponownie. W międzyczasie mógł zmienić się grafik instruktora, lekcja albo wolny termin.';

// The commit refusals a fresh preview cures: availability, a lesson or a slot changed after it was drawn.
const STALE_PREVIEW_ERROR_CODES: ReadonlySet<string> = new Set([
    'outside_instructor_availability',
    'slot_conflicts_with_lesson',
    'slot_conflicts_with_slot',
    'slot_to_delete_not_found',
    'slot_already_booked',
    'slot_in_past',
]);

export const getBookableSlotGenerationCommitErrorDescription = (
    codes: readonly string[],
) =>
    codes.some((code) => STALE_PREVIEW_ERROR_CODES.has(code))
        ? BOOKABLE_SLOT_GENERATION_STALE_PREVIEW_DESCRIPTION
        : undefined;
