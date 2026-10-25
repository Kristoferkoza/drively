import { courseRoutes } from '@/lib/routes';

import { type MyCourseDetail } from './api';

export type SchoolContact = {
    kind: 'thread' | 'phone' | 'email';
    label: string;
    description: string;
    href: string;
};

export const telHref = (phone: string) => `tel:${phone.replace(/\s/g, '')}`;

/** The course thread whenever the learner can write in it, as on the web; e-mail only beside a read-only one. */
export function schoolContacts({
    uuid,
    chatCanSend,
    school,
}: Pick<MyCourseDetail, 'uuid' | 'chatCanSend' | 'school'>): SchoolContact[] {
    const contacts: SchoolContact[] = [];
    if (chatCanSend) {
        contacts.push({
            kind: 'thread',
            label: 'Napisz do szkoły',
            description: 'Odpowiedź zobaczysz w wiadomościach kursu',
            href: courseRoutes.messages.format({ uuid }),
        });
    }
    if (school.phone) {
        contacts.push({
            kind: 'phone',
            label: 'Zadzwoń do szkoły',
            description: school.phone,
            href: telHref(school.phone),
        });
    }
    if (!chatCanSend && school.email) {
        contacts.push({
            kind: 'email',
            label: 'Napisz e-mail',
            description: school.email,
            href: `mailto:${school.email}`,
        });
    }
    return contacts;
}
