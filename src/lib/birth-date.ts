// Wspolna logika walidacji i formatowania daty urodzenia (rejestracja,
// onboarding social, edycja profilu).
//
// Gorna granica wieku to wylacznie ochrona przed literowka w roczniku
// (np. 1850). Celowo NIE ma dolnej granicy wieku - platforma ma wspierac
// takze najmlodszych (karta rowerowa, kategoria AM od 14 lat), wiec
// akceptujemy dowolny wiek, byle data nie byla z przyszlosci.
export const MAX_BIRTH_AGE_YEARS = 120;

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const toDigits = (value: string) => value.replace(/\D/g, '').slice(0, 8);

// Progresywne formatowanie w trakcie pisania: "15031990" -> "15.03.1990",
// "1503" -> "15.03", "150" -> "15.0". Bez koncowej kropki, zeby backspace
// nie walczyl z auto-formatowaniem.
export const birthDateDigitsToDisplay = (value: string): string => {
    const digits = toDigits(value);
    const day = digits.slice(0, 2);
    const month = digits.slice(2, 4);
    const year = digits.slice(4, 8);

    let display = day;
    if (digits.length > 2) display += `.${month}`;
    if (digits.length > 4) display += `.${year}`;
    return display;
};

// "15031990" -> "1990-03-15". Zwraca '' dopoki nie ma pelnych 8 cyfr.
// Uwaga: sprawdza tylko dlugosc, nie poprawnosc kalendarzowa - o tym
// decyduje isBirthDateWithinRange.
export const birthDateDigitsToIso = (value: string): string => {
    const digits = toDigits(value);
    if (digits.length < 8) return '';

    const day = digits.slice(0, 2);
    const month = digits.slice(2, 4);
    const year = digits.slice(4, 8);
    return `${year}-${month}-${day}`;
};

// "1990-03-15" -> "15.03.1990". Puste/niepoprawne wejscie -> ''.
export const birthDateIsoToDisplay = (iso: string): string => {
    if (!ISO_DATE_PATTERN.test(iso)) return '';

    const [year, month, day] = iso.split('-');
    return `${day}.${month}.${year}`;
};

// Waliduje date urodzenia w formacie ISO (YYYY-MM-DD): poprawna kalendarzowo
// (odrzuca np. 2023-02-31, ktore Date "przekreca" na marzec), nie z przyszlosci
// i nie starsza niz MAX_BIRTH_AGE_YEARS. Brak dolnej granicy wieku.
export const isBirthDateWithinRange = (iso: string): boolean => {
    if (!ISO_DATE_PATTERN.test(iso)) return false;

    const [year, month, day] = iso.split('-').map(Number);
    const parsed = new Date(`${iso}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) return false;

    // Odrzuc daty przekrecone przez konstruktor Date (np. 31.02 -> 03.03).
    if (
        parsed.getFullYear() !== year ||
        parsed.getMonth() + 1 !== month ||
        parsed.getDate() !== day
    ) {
        return false;
    }

    const today = new Date();
    const oldest = new Date(
        today.getFullYear() - MAX_BIRTH_AGE_YEARS,
        today.getMonth(),
        today.getDate(),
    );

    return parsed >= oldest && parsed <= today;
};
