'use client';

import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';

import { PAGE_SIZE_OPTIONS } from '@/lib/pagination';

interface PaginationSelectProps {
    id: string;
    pageSize: number;
    onValueChange: (value: string) => void;
}

export const PaginationSelect = ({
    id,
    pageSize,
    onValueChange,
}: PaginationSelectProps) => {
    return (
        <div className="flex items-center gap-2">
            <Label htmlFor={id} className="max-sm:sr-only">
                Elementów na stronie:
            </Label>

            <Select
                size="sm"
                value={pageSize.toString()}
                onValueChange={onValueChange}
            >
                <SelectTrigger id={id}>
                    <SelectValue>{pageSize}</SelectValue>
                </SelectTrigger>

                <SelectContent>
                    {PAGE_SIZE_OPTIONS.map((value) => (
                        <SelectItem key={value} value={value.toString()}>
                            {value}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </div>
    );
};
