import { getSettingsReadOnlyNotice } from '../../../shared/lib/empty-states';

interface SettingsFormNoticeProps {
    canEdit: boolean;
}

export const SettingsFormNotice = ({ canEdit }: SettingsFormNoticeProps) => {
    const notice = getSettingsReadOnlyNotice(canEdit);
    if (!notice) return null;

    return (
        <div className="text-warning-text rounded-md border border-yellow-500/30 bg-yellow-500/12 px-4 py-3 text-sm">
            {notice}
        </div>
    );
};
