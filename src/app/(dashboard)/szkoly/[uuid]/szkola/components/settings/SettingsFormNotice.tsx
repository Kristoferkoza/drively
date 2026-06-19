interface SettingsFormNoticeProps {
    canEdit: boolean;
}

export const SettingsFormNotice = ({ canEdit }: SettingsFormNoticeProps) => {
    if (canEdit) return null;

    return (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            Masz dostęp tylko do podglądu ustawień. Edycja wymaga uprawnienia do
            zarządzania ustawieniami szkoły.
        </div>
    );
};
