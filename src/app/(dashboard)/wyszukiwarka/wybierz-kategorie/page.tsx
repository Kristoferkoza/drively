import { GraduationCap } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { NoticeBox } from '@/components/NoticeBox';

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

            <NoticeBox
                variant="warning"
                title="Zasada aplikacji: jeden aktywny kurs"
                description="W Drively możesz mieć jeden aktywny kurs na raz. To zasada organizacyjna aplikacji, a nie automatyczny wymóg ustawowy. Wymagania kategorii poniżej pochodzą z backendu."
            />

            <CategorySelect categories={categories} />
        </div>
    );
}
