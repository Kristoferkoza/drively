import { schoolContacts } from './schoolContact';

const course = (
    chatCanSend: boolean,
    school: { phone?: string; email?: string },
) => ({
    uuid: '7d12bf4b-45dc-492c-8d0e-70c12b4c90bb',
    chatCanSend,
    school: { name: 'OSK Autowera', city: 'Warszawa', ...school },
});

describe('schoolContacts', () => {
    it('sends a learner who can write to the course thread instead of e-mail', () => {
        const contacts = schoolContacts(
            course(true, {
                phone: '22 123 45 67',
                email: 'biuro@autowera.example',
            }),
        );

        expect(contacts.map((contact) => contact.kind)).toEqual([
            'thread',
            'phone',
        ]);
        expect(contacts[0]).toMatchObject({
            label: 'Napisz do szkoły',
            href: '/kurs/7d12bf4b-45dc-492c-8d0e-70c12b4c90bb/wiadomosci',
        });
    });

    it('names the mail row for what it is when the thread is read-only', () => {
        const contacts = schoolContacts(
            course(false, {
                phone: '22 123 45 67',
                email: 'biuro@autowera.example',
            }),
        );

        expect(contacts.map((contact) => contact.kind)).toEqual([
            'phone',
            'email',
        ]);
        expect(contacts[1]).toMatchObject({
            label: 'Napisz e-mail',
            href: 'mailto:biuro@autowera.example',
        });
        expect(contacts[0]?.href).toBe('tel:221234567');
    });

    it('offers the thread even when the school left no phone or e-mail', () => {
        expect(schoolContacts(course(true, {}))).toHaveLength(1);
        expect(schoolContacts(course(false, {}))).toEqual([]);
    });
});
