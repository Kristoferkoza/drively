import {
    fromIsoBirthDate,
    personalDataSchema,
    toIsoBirthDate,
} from './schemas';

const valid = {
    firstName: 'Jan',
    lastName: 'Kowalski',
    phone: '+48 600 100 200',
    birthDate: '14.03.1998',
};

describe('birth date conversion', () => {
    it('converts between the typed Polish format and ISO', () => {
        expect(toIsoBirthDate('14.03.1998')).toBe('1998-03-14');
        expect(fromIsoBirthDate('1998-03-14')).toBe('14.03.1998');
    });

    it('returns null for anything that is not DD.MM.RRRR', () => {
        for (const input of ['1998-03-14', '14/03/1998', '14.3.1998', '']) {
            expect(toIsoBirthDate(input)).toBeNull();
        }
    });

    it('renders an absent date as an empty field, not as "null"', () => {
        expect(fromIsoBirthDate(null)).toBe('');
        expect(fromIsoBirthDate(undefined)).toBe('');
    });
});

describe('personal data form', () => {
    it('accepts a complete profile', () => {
        expect(personalDataSchema.safeParse(valid).success).toBe(true);
    });

    it('accepts an empty birth date', () => {
        // A social-login account may not carry one yet, and demanding it to
        // save a phone number would block an unrelated edit.
        const result = personalDataSchema.safeParse({
            ...valid,
            birthDate: '',
        });
        expect(result.success).toBe(true);
    });

    it('rejects a date the calendar does not have', () => {
        const result = personalDataSchema.safeParse({
            ...valid,
            birthDate: '31.02.1998',
        });
        expect(result.success).toBe(false);
        expect(result.error?.issues[0]?.message).toMatch(/nie istnieje/);
    });

    it('rejects a date in the future', () => {
        const nextYear = new Date().getFullYear() + 1;
        const result = personalDataSchema.safeParse({
            ...valid,
            birthDate: `01.01.${nextYear}`,
        });
        expect(result.success).toBe(false);
        expect(result.error?.issues[0]?.message).toMatch(/przyszłości/);
    });

    it('rejects a year that is obviously a typo', () => {
        const result = personalDataSchema.safeParse({
            ...valid,
            birthDate: '01.01.1850',
        });
        expect(result.success).toBe(false);
        expect(result.error?.issues[0]?.message).toMatch(/120/);
    });

    it('keeps the youngest users in: there is no lower age bound', () => {
        // Category AM starts at 14, so a recent birth date must pass.
        const teenager = new Date();
        teenager.setFullYear(teenager.getFullYear() - 14);
        const dd = String(teenager.getDate()).padStart(2, '0');
        const mm = String(teenager.getMonth() + 1).padStart(2, '0');

        const result = personalDataSchema.safeParse({
            ...valid,
            birthDate: `${dd}.${mm}.${teenager.getFullYear()}`,
        });
        expect(result.success).toBe(true);
    });

    it('requires a name and a plausible phone number', () => {
        expect(
            personalDataSchema.safeParse({ ...valid, firstName: '  ' }).success,
        ).toBe(false);
        expect(
            personalDataSchema.safeParse({ ...valid, phone: '12' }).success,
        ).toBe(false);
        expect(
            personalDataSchema.safeParse({ ...valid, phone: 'abcdefgh' })
                .success,
        ).toBe(false);
    });
});
