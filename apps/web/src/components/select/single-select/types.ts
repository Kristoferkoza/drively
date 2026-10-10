import type { Select } from 'radix-ui';

import type { SelectOptionInput } from '../types';

type SelectProps = Omit<
    React.ComponentProps<typeof Select.Root>,
    'value' | 'onValueChange'
>;

export interface SingleSelectBaseProps extends SelectProps {
    id?: string;
    label: string;
    /** Visually show the label (defaults to true) */
    showLabel?: boolean;
    placeholder?: string;
    options: readonly SelectOptionInput[];
    /** Text for the clear/reset option (defaults to the placeholder) */
    clearOptionText?: string;
    /** Show a clear/reset option (defaults to true) */
    showClearOption?: boolean;
    containerClassName?: string;
    labelClassName?: string;
    triggerClassName?: string;
    /** ARIA invalid attribute */
    'aria-invalid'?: boolean;
    /** ARIA described by attribute */
    'aria-describedby'?: string;
    /** React Ref to the trigger element */
    ref?: React.Ref<HTMLButtonElement>;
}

export type SingleSelectProps = SingleSelectBaseProps & {
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
};
