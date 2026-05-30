import { GraduationCap } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { CategorySelect } from './components/CategorySelect';
import { getLicenseCategories } from './lib/api';

export default async function CourseCategorySelectPage() {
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
}
