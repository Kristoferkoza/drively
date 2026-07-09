import type { ReadinessInput } from './types';

const readinessDefaults: ReadinessInput[] = [
    {
        id: 'hours',
        label: 'Zrealizowane godziny jazd',
        value: 24,
        suffix: 'h',
        max: 30,
    },
    {
        id: 'maneuvers',
        label: 'Pewność manewrów',
        value: 7,
        suffix: '/10',
        max: 10,
    },
    { id: 'city', label: 'Jazda po mieście', value: 7, suffix: '/10', max: 10 },
    { id: 'theory', label: 'Teoria i znaki', value: 8, suffix: '/10', max: 10 },
    {
        id: 'stress',
        label: 'Opanowanie stresu',
        value: 6,
        suffix: '/10',
        max: 10,
    },
];

export { readinessDefaults };
