export interface WorkflowNode {
    inputs: Record<string, any>;
    class_type: string;
    _meta?: {
        title: string;
    };
}

export type Workflow = Record<string, WorkflowNode>;

export interface GenerateRequest {
    baseUrl: string;
    prompt: string;
    images: {
        portrait1?: string;
        portrait2?: string;
        style?: string;
    };
}

export interface ComfyResponse {
    prompt_id: string;
    number: number;
    node_errors: any;
}

export interface StatusResponse {
    status: "pending" | "running" | "completed" | "failed";
    output?: string;
    error?: string;
}
