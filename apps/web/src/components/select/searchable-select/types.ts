import type { SelectOption } from '../types';

export interface SearchableOption extends SelectOption {
    /** Secondary text, right-aligned and searched as digits (dialling code, category, plate). */
    hint?: string;
    /**
     * Searched but never drawn, for what identifies a person without belonging on
     * the row: an e-mail address is how the office tells two namesakes apart.
     */
    searchText?: string;
}
