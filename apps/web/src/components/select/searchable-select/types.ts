import type { SelectOption } from '../types';

export interface SearchableOption extends SelectOption {
    /** Secondary text, right-aligned and searched as digits (dialling code, category, plate). */
    hint?: string;
}
