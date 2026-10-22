import { HONEYPOT_FIELD_NAME } from './form-data';

/** Hidden from humans and screen readers; `isHoneypotFilled` reads what a bot typed. */
export const HoneypotField = ({ id }: { id: string }) => (
    <div aria-hidden="true" className="hidden">
        <label htmlFor={id}>Nie wypełniaj tego pola</label>
        <input
            id={id}
            name={HONEYPOT_FIELD_NAME}
            type="text"
            tabIndex={-1}
            autoComplete="off"
        />
    </div>
);
