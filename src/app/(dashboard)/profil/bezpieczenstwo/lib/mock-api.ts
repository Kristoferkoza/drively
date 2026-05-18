import { exampleProfileSecurity } from './mock';
import type { ProfileSecurityData } from './schemas';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const getProfileSecurityMock =
    async (): Promise<ProfileSecurityData> => {
        await sleep(250);
        return exampleProfileSecurity;
    };
