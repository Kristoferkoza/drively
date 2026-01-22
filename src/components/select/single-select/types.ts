import type { Root as SelectRoot } from '@radix-ui/react-select';

import type { SelectOptionInput } from '../types';

export interface SingleSelectBaseProps
    extends Omit<React.ComponentProps<typeof SelectRoot>, 'onValueChange'> {
    id?: string;
    label: string;
    /** Visually show the label (defaults to true) */
    showLabel?: boolean;
    placeholder?: string;
    options: readonly SelectOptionInput[];
    /** Text for the clear/reset option (defaults to '-') */
    clearOptionText?: string;
    /** Show a clear/reset option (defaults to true) */
    showClearOption?: boolean;
    containerClassName?: string;
    triggerClassName?: string;
    /** ARIA invalid attribute */
    'aria-invalid'?: boolean;
    /** ARIA described by attribute */
    'aria-describedby'?: string;
    /** React Ref to the trigger element */
    ref?: React.Ref<HTMLButtonElement>;
}

interface StringValuesProps {
    onValueChange?: (value: string) => void;
    allowedValues?: never;
}

interface RestrictedValuesProps<T extends readonly string[]> {
    onValueChange?: (value: T[number]) => void;
    allowedValues: T;
}

export type SingleSelectProps<T extends readonly string[]> =
    SingleSelectBaseProps & (StringValuesProps | RestrictedValuesProps<T>);
