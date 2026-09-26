import { MessageSquareText } from 'lucide-react';

import { IconText } from '@/components/IconText';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import type { FormState } from '@/types/form-state';

import type { MyCourse } from '../lib/schemas';
import { getCourseReviewView } from '../lib/utils';
import { CourseReviewForm } from './CourseReviewForm';
import { CourseReviewPreview } from './CourseReviewPreview';

interface CourseReviewCardProps {
    course: MyCourse;
    createReviewAction: (
        prev: FormState,
        formData: FormData,
    ) => Promise<FormState>;
}

export const CourseReviewCard = ({
    course,
    createReviewAction,
}: CourseReviewCardProps) => {
    const view = getCourseReviewView(course);
    if (!view) return null;

    return (
        <Card>
            <CardHeader>
                <IconText icon={MessageSquareText} iconTone="primary">
                    <CardTitle>Opinia o kursie</CardTitle>
                </IconText>
                <CardDescription>
                    Twoja opinia pomaga szkole i przyszłym kursantom.
                </CardDescription>
            </CardHeader>

            <CardContent>
                {view.kind === 'preview' ? (
                    <CourseReviewPreview review={view.review} />
                ) : (
                    <CourseReviewForm createReviewAction={createReviewAction} />
                )}
            </CardContent>
        </Card>
    );
};
