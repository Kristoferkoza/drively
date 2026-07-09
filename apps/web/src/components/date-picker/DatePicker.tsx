'use client';

import { RangeDatePicker } from './RangeDatePicker';
import { SingleDatePicker } from './SingleDatePicker';
import type { DatePickerProps } from './types';

export const DatePicker = (props: DatePickerProps) =>
    props.mode === 'range' ? (
        <RangeDatePicker {...props} />
    ) : (
        <SingleDatePicker {...props} />
    );
