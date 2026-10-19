export const BOOKABLE_SLOT_GENERATION_STALE_PREVIEW_DESCRIPTION =
    'Odśwież podgląd generatora, sprawdź propozycje i zapisz je ponownie. W międzyczasie mógł zmienić się grafik instruktora, lekcja albo wolny termin.';

const STALE_PREVIEW_ERROR_MARKERS = [
    'odśwież podgląd',
    'koliduje',
    'dostępności instruktora',
    'zajęty przez lekcję',
    'wolnych terminów do usunięcia',
    'terminów z przeszłości',
];

export const getBookableSlotGenerationCommitErrorDescription = (
    message?: string,
) => {
    const normalizedMessage = message?.toLowerCase() ?? '';
    if (!normalizedMessage) return undefined;

    const requiresFreshPreview = STALE_PREVIEW_ERROR_MARKERS.some((marker) =>
        normalizedMessage.includes(marker),
    );

    return requiresFreshPreview
        ? BOOKABLE_SLOT_GENERATION_STALE_PREVIEW_DESCRIPTION
        : undefined;
};
