export const DELETE_ACCOUNT_CONFIRM_PHRASE = 'USUŃ KONTO';

// A refusal (a wrong password, the last person with full access) comes back as
// the backend's own sentence, which is what tells the person what to do next.
export const DELETE_ACCOUNT_MUTATION = {
    key: 'deleted',
    fallbackMessage:
        'Nie udało się usunąć konta. Sprawdź dane i spróbuj ponownie.',
    failureCode: 'ACCOUNT_DELETE_FAILED',
} as const;
