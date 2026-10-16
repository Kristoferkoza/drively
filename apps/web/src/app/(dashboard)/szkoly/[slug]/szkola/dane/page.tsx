import { privatePageMetadata } from '@/lib/seo/metadata';

import { SchoolDataSettingsForm } from '../components/settings/SchoolDataSettingsForm';
import { renderSchoolSettingsPage } from '../lib/settings/render-school-settings-page';

export const metadata = privatePageMetadata(
    'Dane szkoły',
    'Aktualizuj podstawowe dane szkoły jazdy widoczne w panelu i ofercie.',
);

export default renderSchoolSettingsPage({
    title: 'Dane szkoły',
    description:
        'Dane publiczne, adresowe i kontaktowe: widać je w profilu szkoły i korzysta z nich panel pracy.',
    render: (settings, { schoolSlug, canEdit }) => (
        <SchoolDataSettingsForm
            schoolSlug={schoolSlug}
            settings={settings.data}
            canEdit={canEdit}
            updatedAt={settings.updatedAt}
        />
    ),
});
