import { useCallback, useEffect, useRef, useState } from 'react';

import { ApiError } from '@/lib/api/client';

import { type AnswerKey, type ExamSession } from './api';
import { type ExamEngine } from './examEngine';
import { NotEnoughOfflineQuestionsError } from './offline/exam';

const ms = (iso: string) => Date.parse(iso);

export type ExamPhase = 'read' | 'answer';

export type ExamState =
    | 'loading' // restoring a stored session
    | 'idle' // no session, show the start screen
    | 'running' // exam in progress
    | 'done'; // finished/expired, show the result

// Drives the mock exam against the clock in the payload. The client only renders
// countdowns off the payload deadlines and force-submits an empty answer when a
// deadline passes (so a stalled question can't freeze the session). Where the
// exam actually runs is the engine's business: online it is the server, offline
// it is the downloaded package.
export function useExamSession(engine: ExamEngine) {
    const [session, setSession] = useState<ExamSession | null>(null);
    const [state, setState] = useState<ExamState>('loading');
    const [starting, setStarting] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [now, setNow] = useState(() => Date.now());

    // Server/client clock skew: deadlines are server time, so we render against
    // Date.now() + offset. Recomputed on every fresh payload.
    //
    // State rather than a ref, because the clock below is rendered from it. A
    // ref changing does not re-render, so a payload that corrected the skew
    // would have left the countdown showing the old one until something else
    // happened to re-render. It moves only when a server payload arrives, and
    // that already re-renders.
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
            } catch {
                // leave the timeout effect to retry on the next tick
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
        // Reacting to time passing, not deriving state from props: the deadline
        // arrives from the outside and the answer this sends is an action, the
        // same one a tap would send. Moving it into the tick callback would tie
        // the interval to the session and restart the countdown on every
        // answer, which is worse than the exception.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        if (questionOver || examOver) void submitAnswer(null);
    }, [now, offset, state, session, submitAnswer]);

    const start = useCallback(async () => {
        setStarting(true);
        setError(null);
        try {
            applySession(await engine.start());
        } catch (e) {
            setError(startErrorMessage(e));
        } finally {
            setStarting(false);
        }
    }, [engine, applySession]);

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
    if (error instanceof ApiError && error.status === 403) {
        return 'Darmowy limit egzaminów na dziś został wykorzystany.';
    }
    return 'Nie udało się rozpocząć egzaminu. Spróbuj ponownie.';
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
