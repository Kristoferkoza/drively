interface SettingsFormNoticeProps {
    canEdit: boolean;
}

export const SettingsFormNotice = ({ canEdit }: SettingsFormNoticeProps) => {
    if (canEdit) return null;

    return (
        <div className="rounded-xl border border-yellow-500/30 bg-yellow-500/12 px-4 py-3 text-sm text-yellow-700 dark:text-yellow-300">
            Masz dostęp tylko do podglądu ustawień. Edycja wymaga uprawnienia do
            zarządzania ustawieniami szkoły.
        </div>
    );
};
