interface InstructorAssignmentChoice {
    currentUuid: string | null;
    selectedUuid: string | null;
    preferredUuid: string | null;
    preferredName: string;
}

interface InstructorAssignmentConfirmation {
    // Mirrors `assign_course_instructor`: only seating somebody new who is not
    // the learner's pick needs a reason, and only a new instructor is notified.
    overridesPreference: boolean;
    title: string;
    description: string;
    confirmLabel: string;
}

export const getInstructorAssignmentConfirmation = ({
    currentUuid,
    selectedUuid: selected,
    preferredUuid,
    preferredName,
}: InstructorAssignmentChoice): InstructorAssignmentConfirmation => {
    const selectedUuid = selected ?? '';
    const changes = selectedUuid !== (currentUuid ?? '');
    const overridesPreference = Boolean(
        changes &&
        preferredUuid &&
        selectedUuid &&
        selectedUuid !== preferredUuid,
    );

    if (overridesPreference)
        return {
            overridesPreference,
            title: 'Przypisać wbrew wyborowi kursanta?',
            description: `Kursant wskazał ${preferredName}. Zwykłą drogą do zmiany jest propozycja, którą kursant akceptuje. Przypisanie kogoś innego zostanie zapisane w historii kursu razem z podanym powodem.`,
            confirmLabel: 'Przypisz mimo to',
        };
    if (!changes)
        return {
            overridesPreference,
            title: 'Zapisać notatkę przypisania?',
            description:
                'Instruktor zostaje ten sam, więc kursant nie dostanie powiadomienia. Zapisze się tylko notatka wewnętrzna.',
            confirmLabel: 'Zapisz',
        };
    if (!selectedUuid)
        return {
            overridesPreference,
            title: 'Usunąć przypisanie instruktora?',
            description:
                'Kurs zostanie bez przypisanego instruktora. Kursant nie dostanie powiadomienia.',
            confirmLabel: 'Usuń przypisanie',
        };
    return {
        overridesPreference,
        title: 'Zapisać przypisanie instruktora?',
        description:
            'Kursant zobaczy nowego instruktora i dostanie powiadomienie o przypisaniu.',
        confirmLabel: 'Zapisz instruktora',
    };
};
