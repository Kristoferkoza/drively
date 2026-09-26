import { isModuleEnabled } from '@/lib/feature-flags';
import { privatePageMetadata } from '@/lib/seo/metadata';

import { SchoolMediaSettingsSection } from '../components/settings/SchoolMediaSettingsSection';
import { renderSchoolSettingsPage } from '../lib/settings/render-school-settings-page';

const isPublished = isModuleEnabled('marketplace');

export const metadata = privatePageMetadata(
    'Logo i zdjęcia szkoły',
    isPublished
        ? 'Zmień logo i zdjęcie w tle, którymi szkoła przedstawia się w wyszukiwarce.'
        : 'Zmień logo i zdjęcie w tle szkoły.',
);

export default renderSchoolSettingsPage({
    title: 'Logo i zdjęcia',
    description: isPublished
        ? 'Obrazy, którymi szkoła przedstawia się w wyszukiwarce i na swoim profilu. Zmiana jest widoczna publicznie od razu po zapisaniu, a każdy typ obrazu zmieniasz raz na 12 godzin.'
        : 'Logo i zdjęcie w tle szkoły. Na razie nie pokazują się publicznie, widać je w podglądzie poniżej, a każdy typ obrazu zmieniasz raz na 12 godzin.',
    render: (settings, { schoolSlug, canEdit }) => (
        <SchoolMediaSettingsSection
            schoolSlug={schoolSlug}
            settings={settings.data}
            canEdit={canEdit}
        />
    ),
});
