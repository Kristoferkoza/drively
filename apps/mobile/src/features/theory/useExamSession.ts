import { useCallback, useEffect, useRef, useState } from 'react';

import { apiErrorMessage } from '@/lib/api/errorMessage';

import { type AnswerKey } from './api';
import { type ExamSession } from './examApi';
import { type ExamEngine } from './examEngine';
import { NotEnoughOfflineQuestionsError } from './offline/exam';

const ms = (iso: string) => Date.parse(iso);

export type ExamPhase = 'read' | 'answer';

export type ExamState =
    | 'loading' // restoring a stored session
    | 'idle' // no session, show the start screen
    | 'running' // exam in progress
    | 'done'; // finished/expired, show the result

// The client only renders countdowns off the payload deadlines and force-submits an
// empty answer when one passes, so a stalled question cannot freeze the session.
// Where the exam runs is the engine's business.
export function useExamSession(engine: ExamEngine) {
    const [session, setSession] = useState<ExamSession | null>(null);
    const [state, setState] = useState<ExamState>('loading');
    const [starting, setStarting] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [now, setNow] = useState(() => Date.now());

    // Deadlines are server time, so the countdown renders against `Date.now()` plus
    // an offset. State rather than a ref, because the clock is rendered from it and
    // a ref changing would leave a corrected skew unshown.
    const [offset, setOffset] = useState(0);
    const submitLock = useRef(false);

    const applySession = useCallback(
        (next: ExamSession) => {
            setOffset(ms(next.serverNow) - Date.now());
            setSession(next);
            setState(next.status === 'in-progress' ? 'running' : 'done');
            if (next.status !== 'in-progress') {
                engine.release(next);
            }
        },
        [engine],
    );

    // Restore a session already under way (do NOT auto-create: online, creating
    // burns a free daily attempt, and the user starts explicitly either way).
    useEffect(() => {
        let active = true;
        engine
            .restore()
            .then((restored) => {
                if (!active) return;
                // A restore that succeeded clears whatever the previous engine
                // failed at: losing the network swaps the engine mid-screen, and
                // the message from the attempt that failed must not outlive it.
                setError(null);
                if (restored) applySession(restored);
                else setState('idle');
            })
            .catch(() => {
                if (!active) return;
                setError(
                    'Nie udało się wczytać rozpoczętego egzaminu. Sprawdź połączenie i spróbuj ponownie.',
                );
                setState('idle');
            });
        return () => {
            active = false;
        };
    }, [engine, applySession]);

    // Tick while running so the countdowns update and timeouts fire.
    useEffect(() => {
        if (state !== 'running') return;
        const id = setInterval(() => setNow(Date.now()), 500);
        return () => clearInterval(id);
    }, [state]);

    const submitAnswer = useCallback(
        async (answer: AnswerKey | null) => {
            if (!session?.currentQuestion || submitLock.current) return;
            submitLock.current = true;
            setSubmitting(true);
            try {
                applySession(await engine.submit(session, answer));
                setError(null);
            } catch {
                // The timeout effect retries on the next tick; the user has to know
                // their answer did not arrive, or they wait on a question that moved on.
                setError(
                    'Nie udało się wysłać odpowiedzi. Sprawdź połączenie i spróbuj ponownie.',
                );
            } finally {
                submitLock.current = false;
                setSubmitting(false);
            }
        },
        [session, engine, applySession],
    );

    // Auto-submit an empty answer once the current question or the whole exam
    // runs out of time.
    useEffect(() => {
        if (state !== 'running' || !session?.currentQuestion) return;
        const serverNow = Date.now() + offset;
        const questionOver =
            serverNow >= ms(session.currentQuestion.deadlineAt);
        const examOver = serverNow >= ms(session.globalDeadlineAt);
        // The deadline arrives from outside and this sends an action, the same one
        // a tap sends; moving it into the tick would restart the countdown.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        if (questionOver || examOver) void submitAnswer(null);
    }, [now, offset, state, session, submitAnswer]);

    const start = useCallback(
        async (accelerated: boolean) => {
            setStarting(true);
            setError(null);
            try {
                applySession(await engine.start(accelerated));
            } catch (e) {
                setError(startErrorMessage(e));
            } finally {
                setStarting(false);
            }
        },
        [engine, applySession],
    );

    const finish = useCallback(async () => {
        if (!session || submitLock.current) return;
        submitLock.current = true;
        try {
            applySession(await engine.finish(session));
        } catch {
            // ignore; the user can retry
        } finally {
            submitLock.current = false;
        }
    }, [session, engine, applySession]);

    // Derived clock for the current question.
    const clock = deriveClock(session, now + offset);

    return {
        state,
        session,
        starting,
        submitting,
        error,
        start,
        submitAnswer,
        finish,
        ...clock,
    };
}

function startErrorMessage(error: unknown): string {
    if (error instanceof NotEnoughOfflineQuestionsError) {
        return 'Pobrana baza nie ma tylu pytań, ile potrzebuje egzamin. Dobierz zdjęcia i filmy w „Nauka bez internetu”.';
    }
    // The free daily limit and the accelerated mode without access are both a 403,
    // so the backend's sentence says which one it was.
    return apiErrorMessage(error, {
        fallback: 'Nie udało się rozpocząć egzaminu. Spróbuj ponownie.',
    });
}

function deriveClock(session: ExamSession | null, serverNow: number) {
    const question = session?.currentQuestion;
    if (!session || !question) {
        return {
            phase: 'answer' as ExamPhase,
            questionRemaining: 0,
            globalRemaining: 0,
        };
    }
    const readEnd = ms(question.startedAt) + question.readSeconds * 1000;
    const phase: ExamPhase = serverNow < readEnd ? 'read' : 'answer';
    const questionRemaining = Math.max(
        0,
        Math.ceil((ms(question.deadlineAt) - serverNow) / 1000),
    );
    const globalRemaining = Math.max(
        0,
        Math.ceil((ms(session.globalDeadlineAt) - serverNow) / 1000),
    );
    return { phase, questionRemaining, globalRemaining };
}
