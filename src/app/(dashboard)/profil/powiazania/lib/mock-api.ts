import { exampleUserConnections } from './constants';
import type { UserConnections } from './schemas';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const mockConnections: UserConnections = exampleUserConnections;

export const getUserConnectionsMock = async (): Promise<UserConnections> => {
    await sleep(250);
    return mockConnections;
};
