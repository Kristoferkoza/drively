export class HttpError extends Error {
    constructor(
        public path: string,
        public status: number,
        public text?: string,
    ) {
        super(`HTTP ${path} failed with ${status}`);
        this.name = 'HttpError';
        Object.setPrototypeOf(this, HttpError.prototype);
    }
}

export const UNEXPECTED_SERVER_ERROR =
    'Coś poszło nie tak po naszej stronie. Spróbuj ponownie za chwilę.';
export const CONTACT_ADMIN_MESSAGE = 'Jeśli to się powtarza, napisz do nas.';
export const INVALID_DATA_MESSAGE = 'Podane dane są nieprawidłowe.';
export const INVALID_FORM_DATA_MESSAGE = 'Nieprawidłowe dane formularza.';
