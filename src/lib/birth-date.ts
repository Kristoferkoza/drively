// Wspolna walidacja daty urodzenia (rejestracja, onboarding social, edycja
// profilu).
//
// Gorna granica wieku to wylacznie ochrona przed literowka w roczniku
// (np. 1850). Celowo NIE ma dolnej granicy wieku - platforma ma wspierac
// takze najmlodszych (karta rowerowa, kategoria AM od 14 lat), wiec
// akceptujemy dowolny wiek, byle data nie byla z przyszlosci.
export const MAX_BIRTH_AGE_YEARS = 120;

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const BIRTH_DATE_VALIDATION_MESSAGES = {
    invalidFormat: 'Podaj datę urodzenia w formacie DD.MM.RRRR',
    invalidCalendarDate: 'Podana data urodzenia nie istnieje w kalendarzu',
    futureDate: 'Data urodzenia nie może być z przyszłości',
    tooOld: `Podaj datę urodzenia nie starszą niż ${MAX_BIRTH_AGE_YEARS} lat`,
} as const;

// Zwraca precyzyjny komunikat walidacji daty urodzenia w formacie ISO
// (YYYY-MM-DD). Komunikaty sa po polsku, bo trafiaja bezposrednio do
// formularzy uzytkownika.
export const getBirthDateValidationError = (iso: string): string | null => {
    if (!ISO_DATE_PATTERN.test(iso)) {
        return BIRTH_DATE_VALIDATION_MESSAGES.invalidFormat;
    }

    const [year, month, day] = iso.split('-').map(Number);
    const parsed = new Date(`${iso}T00:00:00`);

    if (Number.isNaN(parsed.getTime())) {
        return BIRTH_DATE_VALIDATION_MESSAGES.invalidCalendarDate;
    }

    // Odrzuc daty przekrecone przez konstruktor Date (np. 31.02 -> 03.03).
    if (
        parsed.getFullYear() !== year ||
        parsed.getMonth() + 1 !== month ||
        parsed.getDate() !== day
    ) {
        return BIRTH_DATE_VALIDATION_MESSAGES.invalidCalendarDate;
    }

    const today = new Date();
    const oldest = new Date(
        today.getFullYear() - MAX_BIRTH_AGE_YEARS,
        today.getMonth(),
        today.getDate(),
    );

    if (parsed > today) {
        return BIRTH_DATE_VALIDATION_MESSAGES.futureDate;
    }

    if (parsed < oldest) {
        return BIRTH_DATE_VALIDATION_MESSAGES.tooOld;
    }

    return null;
};

// Waliduje date urodzenia w formacie ISO (YYYY-MM-DD): poprawna kalendarzowo
// (odrzuca np. 2023-02-31, ktore Date "przekreca" na marzec), nie z przyszlosci
// i nie starsza niz MAX_BIRTH_AGE_YEARS. Brak dolnej granicy wieku.
export const isBirthDateWithinRange = (iso: string): boolean =>
    getBirthDateValidationError(iso) === null;
