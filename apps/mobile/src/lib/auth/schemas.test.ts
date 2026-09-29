import { loginSchema, registerSchema } from './schemas';

// The backend validates all of this again. These rules exist to tell somebody
// on a phone what is wrong before they wait for a round trip.

const VALID = {
    firstName: 'Jan',
    lastName: 'Kowalski',
    birthDate: '2000-05-17',
    email: 'jan@przyklad.pl',
    phone: '+48 600 100 200',
    password: 'BardzoDlugieHaslo1',
    confirmPassword: 'BardzoDlugieHaslo1',
    confirmData: true,
    acceptTerms: true,
    acceptPrivacy: true,
};

const errorFor = (field: string, values: Record<string, unknown>) => {
    const result = registerSchema.safeParse(values);
    if (result.success) return null;
    return (
        result.error.issues.find((issue) => issue.path[0] === field)?.message ??
        null
    );
};

describe('registerSchema', () => {
    it('accepts a complete form', () => {
        expect(registerSchema.safeParse(VALID).success).toBe(true);
    });

    it('names the missing field rather than failing as a whole', () => {
        expect(errorFor('firstName', { ...VALID, firstName: '  ' })).toBe(
            'Podaj imię',
        );
        expect(errorFor('phone', { ...VALID, phone: '12' })).toBe(
            'Podaj poprawny numer telefonu',
        );
    });

    it('asks for a missing e-mail before judging its format', () => {
        expect(errorFor('email', { ...VALID, email: '  ' })).toBe(
            'Podaj adres e-mail',
        );
        expect(errorFor('email', { ...VALID, email: 'jan@' })).toBe(
            'Nieprawidłowy adres e-mail',
        );
    });

    it('asks for the date in the format the field shows', () => {
        expect(
            errorFor('birthDate', { ...VALID, birthDate: '17.05.2000' }),
        ).toBe('Użyj formatu RRRR-MM-DD');
    });

    it('refuses a birth date from the future', () => {
        const nextYear = new Date().getFullYear() + 1;

        expect(
            errorFor('birthDate', { ...VALID, birthDate: `${nextYear}-01-01` }),
        ).toBe('Data urodzenia nie może być z przyszłości');
    });

    // No lower age bound, matching the web form: the cycling card and category
    // AM put real learners well under the age of a car licence.
    it('accepts a learner too young for a car licence', () => {
        const recentYear = new Date().getFullYear() - 12;

        expect(
            errorFor('birthDate', {
                ...VALID,
                birthDate: `${recentYear}-01-01`,
            }),
        ).toBeNull();
    });

    it('puts the mismatch on the second password, where it is fixed', () => {
        expect(
            errorFor('confirmPassword', {
                ...VALID,
                confirmPassword: 'InneDlugieHaslo1',
            }),
        ).toBe('Hasła nie są zgodne');
    });

    it('treats every consent as required', () => {
        expect(errorFor('confirmData', { ...VALID, confirmData: false })).toBe(
            'Potwierdź poprawność danych',
        );
        expect(errorFor('acceptTerms', { ...VALID, acceptTerms: false })).toBe(
            'Zaakceptuj regulamin',
        );
        expect(
            errorFor('acceptPrivacy', { ...VALID, acceptPrivacy: false }),
        ).toBe('Zaakceptuj politykę prywatności');
    });

    it('holds the password to the length the backend enforces', () => {
        expect(
            errorFor('password', {
                ...VALID,
                password: 'Krotkie1',
                confirmPassword: 'Krotkie1',
            }),
        ).toBe('Hasło musi mieć minimum 10 znaków');
    });
});

describe('loginSchema', () => {
    const emailError = (email: string) => {
        const result = loginSchema.safeParse({ email, password: 'haslo' });
        return result.success
            ? null
            : (result.error.issues[0]?.message ?? null);
    };

    it('asks for a missing e-mail before judging its format', () => {
        expect(emailError('')).toBe('Podaj adres e-mail');
        expect(emailError('jan@')).toBe('Nieprawidłowy adres e-mail');
        expect(emailError('jan@przyklad.pl')).toBeNull();
    });
});
