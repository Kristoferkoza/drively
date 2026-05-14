import 'server-only';

import { randomUUID } from 'crypto';

import type {
    MockExamAnswerKey,
    MockExamAnswerRecord,
    MockExamMedia,
    MockExamQuestion,
    MockExamQuestionOption,
    MockExamQuestionState,
    MockExamResult,
    MockExamScope,
    MockExamSessionPayload,
    MockExamStatus,
} from './mock-exam.types';

const EXAM_TOTAL_SECONDS = 25 * 60;
const PASS_SCORE = 68;
const MAX_SCORE = 74;

const BASIC_READ_SECONDS = 20;
const BASIC_ANSWER_SECONDS = 15;
const SPECIALIST_TOTAL_SECONDS = 50;

type StoredSession = {
    id: string;
    status: MockExamStatus;
    startedAtMs: number;
    currentIndex: number;
    currentQuestionStartedAtMs: number;
    questions: MockExamQuestion[];
    answers: MockExamAnswerRecord[];
};

const YES_NO_OPTIONS: MockExamQuestionOption[] = [
    { key: 'TAK', label: 'Tak' },
    { key: 'NIE', label: 'Nie' },
];

const intersectionVideoMedia: MockExamMedia = {
    type: 'video',
    mimeType: 'video/mp4',
    title: 'Sytuacja na skrzyżowaniu',
    description:
        'Placeholder pod nagranie pokazujące zachowanie kierujących przed skrzyżowaniem.',
    alt: 'Nagranie przedstawiające sytuację drogową na skrzyżowaniu.',
};

const driverPerspectiveImageMedia: MockExamMedia = {
    type: 'image',
    title: 'Widok z perspektywy kierowcy',
    description:
        'Placeholder pod zdjęcie, które można później zastąpić właściwym materiałem egzaminacyjnym.',
    alt: 'Zdjęcie przedstawiające widok z perspektywy kierowcy.',
};

const cityManeuverVideoMedia: MockExamMedia = {
    type: 'video',
    mimeType: 'video/mp4',
    title: 'Manewr w ruchu miejskim',
    description:
        'Placeholder pod krótkie nagranie z manewrem wymagającym oceny sytuacji.',
    alt: 'Nagranie przedstawiające manewr w ruchu miejskim.',
};

const roadConditionsImageMedia: MockExamMedia = {
    type: 'image',
    title: 'Warunki na drodze',
    description:
        'Placeholder pod zdjęcie pokazujące oznakowanie, pogodę lub geometrię drogi.',
    alt: 'Zdjęcie przedstawiające warunki na drodze.',
};

function getMockMediaDescriptor(mediaIndex: number): MockExamMedia {
    switch (mediaIndex) {
        case 0:
            return intersectionVideoMedia;
        case 1:
            return driverPerspectiveImageMedia;
        case 2:
            return cityManeuverVideoMedia;
        default:
            return roadConditionsImageMedia;
    }
}

function getMockMedia(
    index: number,
    scope: MockExamScope,
): MockExamMedia {
    const offset = scope === 'basic' ? 0 : 1;
    const mediaIndex = (index + offset) % 4;

    return {
        ...getMockMediaDescriptor(mediaIndex),
    };
}

const globalForMockExam = globalThis as unknown as {
    __mockExamSessions?: Map<string, StoredSession>;
};

const sessionStore =
    globalForMockExam.__mockExamSessions ??
    (globalForMockExam.__mockExamSessions = new Map<string, StoredSession>());

const basicTemplates: Array<{
    text: string;
    correctAnswer: 'TAK' | 'NIE';
}> = [
    {
        text: 'Czy przed zmianą pasa ruchu należy upewnić się, że manewr nie spowoduje zagrożenia?',
        correctAnswer: 'TAK',
    },
    {
        text: 'Czy wolno wjechać na skrzyżowanie, jeśli po drugiej stronie nie ma miejsca do kontynuowania jazdy?',
        correctAnswer: 'NIE',
    },
    {
        text: 'Czy zbliżając się do przejścia dla pieszych należy zachować szczególną ostrożność?',
        correctAnswer: 'TAK',
    },
    {
        text: 'Czy możesz korzystać z telefonu trzymanego w dłoni podczas jazdy?',
        correctAnswer: 'NIE',
    },
    {
        text: 'Czy kierujący ma obowiązek obserwować znaki pionowe i poziome podczas jazdy?',
        correctAnswer: 'TAK',
    },
    {
        text: 'Czy wolno wyprzedzać bez upewnienia się, że masz dostateczną widoczność i miejsce?',
        correctAnswer: 'NIE',
    },
    {
        text: 'Czy kierowca powinien dostosować prędkość do warunków atmosferycznych i natężenia ruchu?',
        correctAnswer: 'TAK',
    },
    {
        text: 'Czy można ignorować światło żółte, jeśli kierujący się spieszy?',
        correctAnswer: 'NIE',
    },
    {
        text: 'Czy przed ruszeniem należy upewnić się, że drzwi pojazdu są zamknięte?',
        correctAnswer: 'TAK',
    },
    {
        text: 'Czy można zatrzymać pojazd na przejeździe kolejowym?',
        correctAnswer: 'NIE',
    },
];

const specialistTemplates: Array<{
    text: string;
    options: [string, string, string];
    correctAnswer: 'A' | 'B' | 'C';
}> = [
    {
        text: 'Która czynność najlepiej zmniejsza ryzyko poślizgu na mokrej nawierzchni?',
        options: [
            'Gwałtowne hamowanie przed zakrętem',
            'Płynne operowanie gazem i kierownicą',
            'Jazda ze stale wciśniętym sprzęgłem',
        ],
        correctAnswer: 'B',
    },
    {
        text: 'Który wskaźnik na desce rozdzielczej powinien skłonić Cię do natychmiastowego zatrzymania pojazdu?',
        options: [
            'Kontrolka ciśnienia oleju',
            'Wskaźnik temperatury zewnętrznej',
            'Kontrolka świateł pozycyjnych',
        ],
        correctAnswer: 'A',
    },
    {
        text: 'Jak należy przewozić dziecko wymagające fotelika bezpieczeństwa?',
        options: [
            'Na kolanach pasażera',
            'W odpowiednio dobranym foteliku lub urządzeniu przytrzymującym',
            'Wyłącznie na tylnym siedzeniu bez pasów',
        ],
        correctAnswer: 'B',
    },
    {
        text: 'Co jest najwłaściwszą reakcją na zjawisko aquaplaningu?',
        options: [
            'Wykonać gwałtowny skręt kierownicą',
            'Dodać gazu, aby odzyskać sterowność',
            'Utrzymać kierunek i łagodnie zmniejszać prędkość',
        ],
        correctAnswer: 'C',
    },
    {
        text: 'Które działanie poprawia widoczność podczas jazdy nocą w deszczu?',
        options: [
            'Utrzymywanie czystej szyby i sprawnych wycieraczek',
            'Wyłączanie nawiewu, aby oszczędzać paliwo',
            'Jazda wyłącznie na światłach pozycyjnych',
        ],
        correctAnswer: 'A',
    },
    {
        text: 'Jak najbezpieczniej przygotować się do hamowania awaryjnego?',
        options: [
            'Trzymać nogę stale na sprzęgle',
            'Zachować odpowiedni odstęp od poprzedzającego pojazdu',
            'Jechac możliwie blisko poprzedzającego auta',
        ],
        correctAnswer: 'B',
    },
    {
        text: 'Co należy zrobić, gdy samochód zaczyna ściągać na jedną stronę podczas hamowania?',
        options: [
            'Sprawdzić stan układu hamulcowego w serwisie',
            'Zwiększyć ciśnienie w klimatyzacji',
            'Wyłączyć radio i kontynuować jazdę',
        ],
        correctAnswer: 'A',
    },
    {
        text: 'Jakie działanie najbardziej ogranicza zmęczenie podczas dłuższej jazdy?',
        options: [
            'Regularne przerwy i przewietrzanie kabiny',
            'Głośna muzyka i przyspieszanie',
            'Jazda bez żadnych postojów aż do celu',
        ],
        correctAnswer: 'A',
    },
];

function shuffle<T>(items: T[]): T[] {
    const copy = [...items];

    for (let i = copy.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        // eslint-disable-next-line security/detect-object-injection
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }

    return copy;
}

function createBasicQuestion(
    index: number,
    points: 1 | 2 | 3,
): MockExamQuestion {
    const template = basicTemplates[index % basicTemplates.length];

    return {
        id: `basic-${points}-${index + 1}`,
        scope: 'basic',
        points,
        text: template.text,
        options: YES_NO_OPTIONS,
        correctAnswer: template.correctAnswer,
        media: index % 3 !== 1 ? getMockMedia(index, 'basic') : undefined,
    };
}

function createSpecialistQuestion(
    index: number,
    points: 1 | 2 | 3,
): MockExamQuestion {
    const template = specialistTemplates[index % specialistTemplates.length];

    return {
        id: `specialist-${points}-${index + 1}`,
        scope: 'specialist',
        points,
        text: template.text,
        options: [
            { key: 'A', label: template.options[0] },
            { key: 'B', label: template.options[1] },
            { key: 'C', label: template.options[2] },
        ],
        correctAnswer: template.correctAnswer,
        media: index % 4 !== 0 ? getMockMedia(index, 'specialist') : undefined,
    };
}

const QUESTION_BANK: MockExamQuestion[] = [
    ...Array.from({ length: 14 }, (_, index) => createBasicQuestion(index, 3)),
    ...Array.from({ length: 10 }, (_, index) => createBasicQuestion(index, 2)),
    ...Array.from({ length: 8 }, (_, index) => createBasicQuestion(index, 1)),
    ...Array.from({ length: 8 }, (_, index) =>
        createSpecialistQuestion(index, 3),
    ),
    ...Array.from({ length: 6 }, (_, index) =>
        createSpecialistQuestion(index, 2),
    ),
    ...Array.from({ length: 4 }, (_, index) =>
        createSpecialistQuestion(index, 1),
    ),
];

function pickQuestions(
    scope: 'basic' | 'specialist',
    points: 1 | 2 | 3,
    count: number,
) {
    return shuffle(
        QUESTION_BANK.filter(
            (question) =>
                question.scope === scope && question.points === points,
        ),
    ).slice(0, count);
}

function getQuestionTiming(question: MockExamQuestion) {
    if (question.scope === 'basic') {
        return {
            readSeconds: BASIC_READ_SECONDS,
            answerSeconds: BASIC_ANSWER_SECONDS,
            totalSeconds: BASIC_READ_SECONDS + BASIC_ANSWER_SECONDS,
        };
    }

    return {
        readSeconds: 0,
        answerSeconds: SPECIALIST_TOTAL_SECONDS,
        totalSeconds: SPECIALIST_TOTAL_SECONDS,
    };
}

function toQuestionState(
    question: MockExamQuestion,
    startedAtMs: number,
): MockExamQuestionState {
    const timing = getQuestionTiming(question);

    return {
        ...question,
        startedAtMs,
        readSeconds: timing.readSeconds,
        answerSeconds: timing.answerSeconds,
        deadlineAtMs: startedAtMs + timing.totalSeconds * 1000,
    };
}

function getGlobalDeadlineAtMs(session: StoredSession) {
    return session.startedAtMs + EXAM_TOTAL_SECONDS * 1000;
}

function getQuestionDeadlineAtMs(
    question: MockExamQuestion,
    startedAtMs: number,
) {
    return startedAtMs + getQuestionTiming(question).totalSeconds * 1000;
}

function appendTimedOutAnswer(
    session: StoredSession,
    question: MockExamQuestion,
) {
    session.answers.push({
        questionId: question.id,
        selectedAnswer: null,
        isCorrect: false,
        awardedPoints: 0,
        timedOut: true,
    });
}

function finishSessionIfOutOfQuestions(session: StoredSession) {
    if (session.currentIndex >= session.questions.length) {
        session.status = 'finished';
    }
}

function syncSessionWithNow(session: StoredSession, nowMs = Date.now()) {
    if (session.status !== 'in-progress') {
        return;
    }

    const globalDeadlineAtMs = getGlobalDeadlineAtMs(session);

    while (session.status === 'in-progress') {
        const currentQuestion = session.questions[session.currentIndex];

        if (!currentQuestion) {
            session.status = 'finished';
            return;
        }

        const questionDeadlineAtMs = getQuestionDeadlineAtMs(
            currentQuestion,
            session.currentQuestionStartedAtMs,
        );
        const effectiveDeadlineAtMs = Math.min(
            questionDeadlineAtMs,
            globalDeadlineAtMs,
        );

        if (nowMs < effectiveDeadlineAtMs) {
            return;
        }

        appendTimedOutAnswer(session, currentQuestion);
        session.currentIndex += 1;

        finishSessionIfOutOfQuestions(session);

        if (session.status !== 'in-progress') {
            return;
        }

        if (effectiveDeadlineAtMs >= globalDeadlineAtMs) {
            session.status = 'expired';
            return;
        }

        session.currentQuestionStartedAtMs = effectiveDeadlineAtMs;
    }
}

function buildResult(session: StoredSession): MockExamResult {
    const score = session.answers.reduce(
        (sum, answer) => sum + answer.awardedPoints,
        0,
    );

    const correctAnswers = session.answers.filter(
        (answer) => answer.isCorrect,
    ).length;

    return {
        score,
        maxScore: MAX_SCORE,
        passScore: PASS_SCORE,
        passed: score >= PASS_SCORE,
        correctAnswers,
        totalAnswers: session.questions.length,
    };
}

function serializeSession(session: StoredSession): MockExamSessionPayload {
    const currentQuestion = session.questions[session.currentIndex] ?? null;

    return {
        sessionId: session.id,
        status: session.status,
        currentIndex: session.currentIndex,
        totalQuestions: session.questions.length,
        startedAtMs: session.startedAtMs,
        globalDeadlineAtMs: getGlobalDeadlineAtMs(session),
        currentQuestion:
            session.status === 'in-progress' && currentQuestion
                ? toQuestionState(
                      currentQuestion,
                      session.currentQuestionStartedAtMs,
                  )
                : null,
        answers: session.answers,
        reviewQuestions:
            session.status === 'in-progress' ? undefined : session.questions,
        result: session.status === 'in-progress' ? null : buildResult(session),
    };
}

type SubmitMockExamAnswerResult =
    | { status: 'ok'; session: MockExamSessionPayload }
    | { status: 'not-found' }
    | { status: 'stale-question' }
    | { status: 'invalid-answer' };

export function createMockExamSession(): MockExamSessionPayload {
    const questions = [
        ...pickQuestions('basic', 3, 10),
        ...pickQuestions('basic', 2, 6),
        ...pickQuestions('basic', 1, 4),
        ...pickQuestions('specialist', 3, 6),
        ...pickQuestions('specialist', 2, 4),
        ...pickQuestions('specialist', 1, 2),
    ];

    const now = Date.now();

    const session: StoredSession = {
        id: randomUUID(),
        status: 'in-progress',
        startedAtMs: now,
        currentIndex: 0,
        currentQuestionStartedAtMs: now,
        questions,
        answers: [],
    };

    sessionStore.set(session.id, session);

    return serializeSession(session);
}

export function getMockExamSession(
    sessionId: string,
): MockExamSessionPayload | null {
    const session = sessionStore.get(sessionId);

    if (!session) {
        return null;
    }

    syncSessionWithNow(session);

    return serializeSession(session);
}

export function submitMockExamAnswer(params: {
    sessionId: string;
    questionId?: string;
    selectedAnswer: MockExamAnswerKey | null;
}): SubmitMockExamAnswerResult {
    const session = sessionStore.get(params.sessionId);

    if (!session) {
        return { status: 'not-found' };
    }

    if (session.status !== 'in-progress') {
        return { status: 'ok', session: serializeSession(session) };
    }

    const currentQuestion = session.questions[session.currentIndex];

    if (!currentQuestion) {
        session.status = 'finished';

        return { status: 'ok', session: serializeSession(session) };
    }

    if (params.questionId && params.questionId !== currentQuestion.id) {
        return { status: 'stale-question' };
    }

    const selectedAnswer = params.selectedAnswer;
    const allowedAnswerKeys = currentQuestion.options.map(
        (option) => option.key,
    );

    if (
        selectedAnswer !== null &&
        !allowedAnswerKeys.includes(selectedAnswer)
    ) {
        return { status: 'invalid-answer' };
    }

    const now = Date.now();
    const questionState = toQuestionState(
        currentQuestion,
        session.currentQuestionStartedAtMs,
    );
    const effectiveDeadlineAtMs = Math.min(
        questionState.deadlineAtMs,
        getGlobalDeadlineAtMs(session),
    );
    const timedOut = now >= effectiveDeadlineAtMs;
    const normalizedSelectedAnswer = timedOut ? null : selectedAnswer;
    const isCorrect =
        !timedOut && normalizedSelectedAnswer === currentQuestion.correctAnswer;
    const awardedPoints = isCorrect ? currentQuestion.points : 0;

    session.answers.push({
        questionId: currentQuestion.id,
        selectedAnswer: normalizedSelectedAnswer,
        isCorrect,
        awardedPoints,
        timedOut,
    });

    session.currentIndex += 1;

    finishSessionIfOutOfQuestions(session);

    if (session.status !== 'in-progress') {
        return { status: 'ok', session: serializeSession(session) };
    }

    session.currentQuestionStartedAtMs = timedOut ? effectiveDeadlineAtMs : now;
    syncSessionWithNow(session, now);

    return { status: 'ok', session: serializeSession(session) };
}
