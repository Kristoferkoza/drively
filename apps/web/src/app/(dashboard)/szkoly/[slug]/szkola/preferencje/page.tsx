import { privatePageMetadata } from '@/lib/seo/metadata';

import { SchoolPreferencesSettingsForm } from '../components/settings/SchoolPreferencesSettingsForm';
import { renderSchoolSettingsPage } from '../lib/settings/renderSchoolSettingsPage';

export const metadata = privatePageMetadata(
    'Preferencje szkoły',
    'Dostosuj ustawienia pracy szkoły i domyślne preferencje obsługi kursantów.',
);

export default renderSchoolSettingsPage({
    title: 'Preferencje',
    description:
        'Ustaw zachowanie profilu szkoły i domyślne decyzje widoczne w panelu administracyjnym.',
    render: (settings, { schoolSlug, canEdit }) => (
        <SchoolPreferencesSettingsForm
            schoolSlug={schoolSlug}
            preferences={settings.preferences}
            canEdit={canEdit}
        />
    ),
});
