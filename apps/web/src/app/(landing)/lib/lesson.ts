// One invented lesson, told by every scene of the landing page.
export const LESSON = {
    learner: 'Ewa Poprawka',
    instructor: 'Adam Nowicki',
    date: 'wtorek, 22 grudnia',
    time: '13:30–15:00',
    topic: 'Ruch miejski, parkowanie',
    distance: '38 km',
    car: 'WAB 0001',
    hoursBefore: 10.5,
    hoursAfter: 12,
    hoursRequired: 30,
} as const;

/** The minute each side signs, counted from the end of the lesson at 15:00. */
export const INSTRUCTOR_SIGNS_AT = 2;
export const LEARNER_SIGNS_AT = 4;

export const formatClock = (minute: number) =>
    `15:${String(minute).padStart(2, '0')}`;

export const formatHours = (hours: number) =>
    hours.toLocaleString('pl-PL', { maximumFractionDigits: 1 });
