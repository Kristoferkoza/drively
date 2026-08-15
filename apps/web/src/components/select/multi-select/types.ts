import type { SelectOptionInput } from '../types';

type TriggerProps = Omit<
    React.ComponentPropsWithRef<'button'>,
    'value' | 'defaultValue' | 'onChange'
>;

export interface MultiSelectBaseProps extends TriggerProps {
    label: string;
    /** Optional form field name. Selected values are submitted as repeated hidden inputs. */
    name?: string;
    /** Visually show the label (defaults to true) */
    showLabel?: boolean;
    placeholder?: string;
    options: readonly SelectOptionInput[];
    /** Maximum number of items to display in the trigger (defaults to 1) */
    maxItemsDisplayed?: number;
    containerClassName?: string;
    triggerClassName?: string;
}

export type MultiSelectProps = MultiSelectBaseProps & {
    value?: string[];
    /** Called once when the popover closes with a changed selection, not on each toggle */
    onValueChange?: (value: string[]) => void;
};
