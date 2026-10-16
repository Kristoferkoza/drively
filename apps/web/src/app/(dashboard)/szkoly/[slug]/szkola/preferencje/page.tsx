import { isModuleEnabled } from '@/lib/feature-flags';
import { privatePageMetadata } from '@/lib/seo/metadata';

import { SchoolPreferencesSettingsForm } from '../components/settings/SchoolPreferencesSettingsForm';
import { renderSchoolSettingsPage } from '../lib/settings/render-school-settings-page';

export const metadata = privatePageMetadata(
    'Preferencje szkoły',
    'Dostosuj ustawienia pracy szkoły i domyślne preferencje obsługi kursantów.',
);

export default renderSchoolSettingsPage({
    title: 'Preferencje',
    // The visibility switch exists only with the marketplace module.
    description: isModuleEnabled('marketplace')
        ? 'Ustaw widoczność szkoły w publicznej wyszukiwarce i wyprzedzenie, z jakim kursant może sam odwołać albo przełożyć jazdę.'
        : 'Ustaw, z jakim wyprzedzeniem kursant może sam odwołać albo przełożyć jazdę.',
    render: (settings, { schoolSlug, canEdit }) => (
        <SchoolPreferencesSettingsForm
            schoolSlug={schoolSlug}
            preferences={settings.preferences}
            canEdit={canEdit}
            updatedAt={settings.updatedAt}
        />
    ),
});
