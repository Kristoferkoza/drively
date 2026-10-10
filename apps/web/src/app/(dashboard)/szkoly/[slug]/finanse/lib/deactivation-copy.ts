/** Deactivating takes a product off new purchases; what was already bought stays. */
export interface DeactivationCopy {
    label: string;
    title: string;
    description: string;
}

export const getCourseOfferDeactivationCopy = (
    name: string,
): DeactivationCopy => ({
    label: 'Dezaktywuj ofertę',
    title: `Dezaktywować ofertę „${name}”?`,
    description:
        'Kursanci nie zobaczą jej w cenniku i nie zapiszą się na nią. Istniejące zapisy i płatności zostają.',
});

export const getSchoolServiceDeactivationCopy = (
    name: string,
): DeactivationCopy => ({
    label: 'Dezaktywuj usługę',
    title: `Dezaktywować usługę „${name}”?`,
    description:
        'Kursanci nie kupią jej ani osobno, ani jako dodatku. Istniejące zamówienia i ich realizacja zostają.',
});
