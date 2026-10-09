'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';

import {
    Check,
    FolderOpen,
    MoreHorizontal,
    UserX,
    XCircle,
} from 'lucide-react';

import { restoreFocus } from '@/components/restore-focus';
import { Button } from '@/components/ui/button';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';
import { Separator } from '@/components/ui/separator';

import type {
    DrivingLesson as Lesson,
    LessonSchedulingOptions,
} from '@/lib/lesson/schemas';
import { schoolRoutes } from '@/lib/routes';

import { withLessonReturn } from '../../lib/lesson-return';
import { useLessonReturnHref } from '../../lib/use-lesson-return-href';
import { CancelLessonDialog } from './CancelLessonDialog';
import { CompleteLessonButton } from './CompleteLessonButton';
import { LessonDocumentationDialog } from './LessonDocumentationDialog';
import { LessonScheduleDialog } from './LessonScheduleDialog';
import { NoShowLessonButton } from './NoShowLessonButton';

type MenuAction = 'complete' | 'cancel' | 'no-show';

const actionTriggerClassName = 'w-full justify-start';

interface LessonActionsMenuProps {
    lesson: Lesson;
    schoolSlug: string;
    schedulingOptions?: LessonSchedulingOptions | null;
}

// "Zakończ" is the one filled action; the ones that undo the plan sit apart below.
export const LessonActionsMenu = ({
    lesson,
    schoolSlug,
    schedulingOptions,
}: LessonActionsMenuProps) => {
    const [menuOpen, setMenuOpen] = useState(false);
    const [action, setAction] = useState<MenuAction | null>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const returnHref = useLessonReturnHref();

    const canManagePlannedLesson =
        lesson.status === 'scheduled' || lesson.status === 'proposed';
    const canReschedule =
        canManagePlannedLesson &&
        lesson.canReschedule &&
        Boolean(schedulingOptions);
    const canCancel = canManagePlannedLesson && lesson.canCancel;
    const canMarkNoShow = lesson.status === 'scheduled' && lesson.canMarkNoShow;
    const canComplete = lesson.status === 'scheduled' && lesson.canComplete;
    const canViewDocumentation = lesson.status === 'completed';
    const hasPlanActions = canComplete || canReschedule || canViewDocumentation;
    const hasUndoActions = canCancel || canMarkNoShow;

    if (!hasPlanActions && !hasUndoActions) return null;

    const choose = (next: MenuAction) => {
        setMenuOpen(false);
        setAction(next);
    };

    return (
        <>
            <Popover open={menuOpen} onOpenChange={setMenuOpen}>
                <PopoverTrigger asChild>
                    <Button
                        ref={triggerRef}
                        size="xs"
                        variant="outline"
                        icon={MoreHorizontal}
                        aria-label="Akcje lekcji"
                    >
                        Akcje
                    </Button>
                </PopoverTrigger>
                <PopoverContent align="end" className="w-52 space-y-2 p-2">
                    {canComplete && (
                        <Button
                            type="button"
                            size="xs"
                            variant="success"
                            icon={Check}
                            className={actionTriggerClassName}
                            onClick={() => choose('complete')}
                        >
                            Zakończ
                        </Button>
                    )}
                    {canReschedule && schedulingOptions && (
                        <LessonScheduleDialog
                            schoolSlug={schoolSlug}
                            options={schedulingOptions}
                            lesson={lesson}
                            triggerClassName={actionTriggerClassName}
                        />
                    )}
                    {canViewDocumentation && (
                        <>
                            <LessonDocumentationDialog
                                schoolSlug={schoolSlug}
                                lessonUuid={lesson.uuid}
                                triggerClassName={actionTriggerClassName}
                            />
                            <Button
                                asChild
                                variant="outline"
                                size="xs"
                                icon={FolderOpen}
                                className={actionTriggerClassName}
                            >
                                <Link
                                    href={withLessonReturn(
                                        schoolRoutes.lessonDocumentation.format(
                                            {
                                                schoolSlug,
                                                lessonUuid: lesson.uuid,
                                            },
                                        ),
                                        returnHref,
                                    )}
                                >
                                    Historia i korekty
                                </Link>
                            </Button>
                        </>
                    )}
                    {hasPlanActions && hasUndoActions && <Separator />}
                    {canCancel && (
                        <Button
                            type="button"
                            size="xs"
                            variant="destructive-outline"
                            icon={XCircle}
                            className={actionTriggerClassName}
                            onClick={() => choose('cancel')}
                        >
                            Odwołaj
                        </Button>
                    )}
                    {canMarkNoShow && (
                        <Button
                            type="button"
                            size="xs"
                            variant="outline"
                            icon={UserX}
                            className={actionTriggerClassName}
                            onClick={() => choose('no-show')}
                        >
                            Nieobecność
                        </Button>
                    )}
                </PopoverContent>
            </Popover>

            {canComplete && (
                <CompleteLessonButton
                    schoolSlug={schoolSlug}
                    lessonUuid={lesson.uuid}
                    menu={{
                        open: action === 'complete',
                        onOpenChange: (open) =>
                            setAction(open ? 'complete' : null),
                        onCloseAutoFocus: (event) =>
                            restoreFocus(event, triggerRef.current),
                    }}
                />
            )}
            {canCancel && (
                <CancelLessonDialog
                    schoolSlug={schoolSlug}
                    lessonUuid={lesson.uuid}
                    menu={{
                        open: action === 'cancel',
                        onOpenChange: (open) =>
                            setAction(open ? 'cancel' : null),
                        onCloseAutoFocus: (event) =>
                            restoreFocus(event, triggerRef.current),
                    }}
                />
            )}
            {canMarkNoShow && (
                <NoShowLessonButton
                    schoolSlug={schoolSlug}
                    lessonUuid={lesson.uuid}
                    menu={{
                        open: action === 'no-show',
                        onOpenChange: (open) =>
                            setAction(open ? 'no-show' : null),
                        onCloseAutoFocus: (event) =>
                            restoreFocus(event, triggerRef.current),
                    }}
                />
            )}
        </>
    );
};
