'use client';

import { SectionHeader } from '@/components/SectionHeader';

import { theoryModules } from '../lib/constants';
import { CategoryListItem } from './CategoryListItem';

export const TheoryCategoriesSection = () => (
    <div className="space-y-3">
        <SectionHeader label="Kategorie pytań" />

        <div className="space-y-2">
            {theoryModules.map((module) => (
                <CategoryListItem
                    key={module.id}
                    module={module}
                    onClick={() => {}}
                />
            ))}
        </div>
    </div>
);
