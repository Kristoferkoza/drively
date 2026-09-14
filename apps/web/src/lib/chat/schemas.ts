import { z } from 'zod';

// Who wrote a chat message: the learner on the course, or somebody on the school's staff.
export const chatSenderRoleSchema = z.enum(['student', 'staff']);
