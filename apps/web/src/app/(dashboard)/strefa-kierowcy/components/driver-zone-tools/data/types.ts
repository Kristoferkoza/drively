interface CostInput {
    id: string;
    label: string;
    value: number;
}

interface ChecklistItem {
    id: string;
    label: string;
    description: string;
}

interface ReadinessInput {
    id: string;
    label: string;
    value: number;
    suffix: string;
    max: number;
}

interface PracticeTopic {
    id: string;
    label: string;
    plan: string[];
    questions: string[];
}

interface TheoryTopic {
    id: string;
    label: string;
    description: string;
    tasks: string[];
}

export type {
    ChecklistItem,
    CostInput,
    PracticeTopic,
    ReadinessInput,
    TheoryTopic,
};
