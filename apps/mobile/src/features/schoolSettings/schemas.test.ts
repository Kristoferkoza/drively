import { contactFieldErrors, schoolContactSchema } from './schemas';

const contact = {
    phone: '+48 500 100 200',
    email: 'kontakt@fenix.pl',
    website: 'https://fenix.pl',
    openingHours: 'pn-pt 9:00-18:00',
    description: 'Szkoła w centrum',
};

describe('schoolContactSchema', () => {
    it('accepts empty optional fields, as the web form does', () => {
        const result = schoolContactSchema.safeParse({
            ...contact,
            email: '',
            website: '',
        });

        expect(result.success).toBe(true);
    });

    it('refuses an address that is not an e-mail or a web page', () => {
        const result = schoolContactSchema.safeParse({
            ...contact,
            email: 'kontakt-fenix.pl',
            website: 'fenix',
        });

        expect(result.success).toBe(false);
        expect(result.error?.issues.map((issue) => issue.path[0])).toEqual([
            'email',
            'website',
        ]);
    });
});

describe('contactFieldErrors', () => {
    it('takes the first message of each field nested under data', () => {
        expect(
            contactFieldErrors({
                data: {
                    email: [
                        'Wprowadź poprawny adres email.',
                        'Drugi komunikat',
                    ],
                    name: ['Pole spoza formularza'],
                },
                codes: { data: { email: ['invalid'] } },
            }),
        ).toEqual({ email: 'Wprowadź poprawny adres email.' });
    });

    it('finds nothing in a refusal that is not about the fields', () => {
        expect(contactFieldErrors({ detail: 'Brak uprawnień.' })).toEqual({});
        expect(contactFieldErrors(null)).toEqual({});
    });
});
