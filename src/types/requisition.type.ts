export interface Item {
    id: string;
    name: string;
}

export interface CreateRequestItem {
    item_id: string;
    quantity: number;
    status?: string;
    reason?: string;
    needed_at?: string | null;
}

export interface RequestItem {
    id: number;
    item_id: string;
    quantity: number;
    status: "pending" | "approved" | "completed" | "cancelled";
    reason?: string;
    needed_at?: string | null;

    item: Item;
}

export interface CreateRequest {
    user_id: string;
    status?: string;
    items: CreateRequestItem[];
}

export interface Request {
    id: string;
    request_number: string;
    status: "pending" | "approved" | "completed" | "cancelled";
    created_at: string;

    request_items: RequestItem[];
}