import { privatePageMetadata } from '@/lib/seo/metadata';

import { SchoolMediaSettingsSection } from '../components/settings/SchoolMediaSettingsSection';
import { renderSchoolSettingsPage } from '../lib/settings/render-school-settings-page';

export const metadata = privatePageMetadata(
    'Logo i zdjęcia szkoły',
    'Zmień logo i zdjęcie w tle, którymi szkoła przedstawia się w wyszukiwarce.',
);

export default renderSchoolSettingsPage({
    title: 'Logo i zdjęcia',
    description:
        'Obrazy, którymi szkoła przedstawia się w wyszukiwarce i na swoim profilu. Zmiana jest widoczna publicznie od razu po zapisaniu, a każdy typ obrazu zmieniasz raz na 12 godzin.',
    render: (settings, { schoolSlug, canEdit }) => (
        <SchoolMediaSettingsSection
            schoolSlug={schoolSlug}
            settings={settings.data}
            canEdit={canEdit}
        />
    ),
});
