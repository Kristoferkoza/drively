import { GraduationCap, SearchIcon } from 'lucide-react';

import { EmptyState, EmptyStateAction } from '@/components/EmptyState';

import { isModuleEnabled } from '@/lib/feature-flags';
import { searchRoutes } from '@/lib/routes';

import { NO_COURSES_DESCRIPTION } from '../lib/empty-states';

export const NoCoursesEmptyState = () => (
    <EmptyState
        icon={GraduationCap}
        title="Brak kursów"
        description={NO_COURSES_DESCRIPTION}
        action={
            isModuleEnabled('marketplace') ? (
                <EmptyStateAction
                    href={searchRoutes.categoryPicker.format()}
                    icon={SearchIcon}
                >
                    Znajdź kurs
                </EmptyStateAction>
            ) : undefined
        }
    />
);
