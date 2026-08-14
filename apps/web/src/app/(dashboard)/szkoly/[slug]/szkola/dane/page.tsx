import { privatePageMetadata } from '@/lib/seo/metadata';

import { SchoolDataSettingsForm } from '../components/settings/SchoolDataSettingsForm';
import { renderSchoolSettingsPage } from '../lib/settings/renderSchoolSettingsPage';

export const metadata = privatePageMetadata(
    'Dane szkoły',
    'Aktualizuj podstawowe dane szkoły jazdy widoczne w panelu i ofercie.',
);

export default renderSchoolSettingsPage({
    title: 'Dane szkoły',
    description:
        'Edytuj podstawowe dane publicznego profilu szkoły, adres, kontakt i widoczność oferty.',
    render: (settings, { schoolSlug, canEdit }) => (
        <SchoolDataSettingsForm
            schoolSlug={schoolSlug}
            settings={settings.data}
            canEdit={canEdit}
        />
    ),
});
