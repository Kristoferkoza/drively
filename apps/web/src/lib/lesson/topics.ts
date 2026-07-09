import type { DrivingLessonTopic } from './schemas';

interface LessonTopicOption {
    value: DrivingLessonTopic;
    label: string;
}

export const drivingLessonTopicOptions = [
    { value: 'GENERAL', label: 'Praktyka ogólna' },
    { value: 'MANEUVERS', label: 'Plac manewrowy' },
    { value: 'PARKING', label: 'Parkowanie' },
    { value: 'CITY_TRAFFIC', label: 'Ruch miejski' },
    { value: 'EXAM_ROUTES', label: 'Trasy egzaminacyjne' },
    { value: 'NIGHT_DRIVING', label: 'Jazda nocna' },
    { value: 'INTERNAL_EXAM', label: 'Egzamin wewnętrzny' },
    { value: 'ADDITIONAL_PRACTICE', label: 'Jazda doszkalająca' },
    { value: 'OTHER', label: 'Inny' },
] satisfies LessonTopicOption[];

export const getDrivingLessonTopicLabel = (topic: DrivingLessonTopic): string =>
    drivingLessonTopicOptions.find((option) => option.value === topic)?.label ??
    'Praktyka ogólna';
