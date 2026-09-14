import { privatePageMetadata } from '@/lib/seo/metadata';

import { SchoolPreferencesSettingsForm } from '../components/settings/SchoolPreferencesSettingsForm';
import { renderSchoolSettingsPage } from '../lib/settings/render-school-settings-page';

export const metadata = privatePageMetadata(
    'Preferencje szkoły',
    'Dostosuj ustawienia pracy szkoły i domyślne preferencje obsługi kursantów.',
);

export default renderSchoolSettingsPage({
    title: 'Preferencje',
    description:
        'Ustaw zachowanie profilu szkoły i jej widoczność w publicznej części aplikacji.',
    render: (settings, { schoolSlug, canEdit }) => (
        <SchoolPreferencesSettingsForm
            schoolSlug={schoolSlug}
            preferences={settings.preferences}
            canEdit={canEdit}
        />
    ),
});
