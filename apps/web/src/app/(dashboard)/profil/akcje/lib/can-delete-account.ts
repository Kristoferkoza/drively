import { DELETE_ACCOUNT_CONFIRM_PHRASE } from './constants';

// Mirrored in the app's `features/account/security.ts`; validate-account-deletion-parity.mjs pins both.
export const canSubmitAccountDeletion = ({
    confirmation,
    currentPassword,
    hasPassword,
}: {
    confirmation: string;
    currentPassword: string;
    hasPassword: boolean;
}): boolean =>
    confirmation === DELETE_ACCOUNT_CONFIRM_PHRASE &&
    (!hasPassword || currentPassword !== '');
