'use client';

import { useTransition } from 'react';

import { EntityListContent } from '@/components/entity';
import { Pagination } from '@/components/pagination/Pagination';

import type { LicenseCategory } from '@/lib/category';

import type { SchoolCourseDocumentListResponse } from '../lib/schemas';
import { DocumentFilters } from './DocumentFilters';
import { DocumentsTable } from './DocumentsTable';

interface DocumentsSectionProps {
    schoolSlug: string;
    documents: SchoolCourseDocumentListResponse;
    canManageDocuments: boolean;
    categories: LicenseCategory[];
    hasActiveFilters: boolean;
}

export const DocumentsSection = ({
    schoolSlug,
    documents,
    canManageDocuments,
    categories,
    hasActiveFilters,
}: DocumentsSectionProps) => {
    const [pending, startTransition] = useTransition();

    return (
        <div className="space-y-4" aria-busy={pending}>
            <DocumentFilters
                startTransition={startTransition}
                categories={categories}
            />
            <EntityListContent pending={pending}>
                <DocumentsTable
                    schoolSlug={schoolSlug}
                    documents={documents.items}
                    canManageDocuments={canManageDocuments}
                    hasActiveFilters={hasActiveFilters}
                />
                <Pagination
                    totalItems={documents.totalCount}
                    pending={pending}
                    startTransition={startTransition}
                />
            </EntityListContent>
        </div>
    );
};
