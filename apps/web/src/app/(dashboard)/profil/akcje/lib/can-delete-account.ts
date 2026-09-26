import { DELETE_ACCOUNT_CONFIRM_PHRASE } from './constants';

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
