import { GraduationCap } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { privatePageMetadata } from '@/lib/seo/metadata';

import { CategorySelect } from './components/CategorySelect';
import { getLicenseCategories } from './lib/api';

export const metadata = privatePageMetadata(
    'Wybierz kategorię kursu',
    'Wskaż kategorię prawa jazdy, aby znaleźć dopasowane kursy i szkoły.',
);
const CourseCategorySelectPage = async () => {
    const categories = await getLicenseCategories();

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={GraduationCap}
                title="Zapisz się na kurs"
                description="Wybierz kategorię prawa jazdy, która Cię interesuje"
            />

            <CategorySelect categories={categories} />
        </div>
    );
};

export default CourseCategorySelectPage;
