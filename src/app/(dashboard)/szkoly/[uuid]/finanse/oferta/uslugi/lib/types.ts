import type { SchoolService } from './schemas';

export interface SchoolServiceMutationResult {
    success: boolean;
    status: number;
    service?: SchoolService;
}
