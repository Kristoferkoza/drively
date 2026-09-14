import type { EditableAvailabilityDateException } from './date-exception-helpers';

interface DateExceptionsHiddenFieldsProps {
    exceptions: EditableAvailabilityDateException[];
}

export const DateExceptionsHiddenFields = ({
    exceptions,
}: DateExceptionsHiddenFieldsProps) => (
    <>
        {exceptions.map((exception, index) => (
            <div
                key={`${exception.date}-${exception.from}-${exception.to}-${index}`}
            >
                {exception.uuid && (
                    <input
                        type="hidden"
                        name={`exceptions.${index}.uuid`}
                        value={exception.uuid}
                    />
                )}
                <input
                    type="hidden"
                    name={`exceptions.${index}.date`}
                    value={exception.date}
                />
                <input
                    type="hidden"
                    name={`exceptions.${index}.from`}
                    value={exception.from}
                />
                <input
                    type="hidden"
                    name={`exceptions.${index}.to`}
                    value={exception.to}
                />
                <input
                    type="hidden"
                    name={`exceptions.${index}.isAvailable`}
                    value={exception.isAvailable ? 'true' : 'false'}
                />
                <input
                    type="hidden"
                    name={`exceptions.${index}.note`}
                    value={exception.note}
                />
            </div>
        ))}
    </>
);
