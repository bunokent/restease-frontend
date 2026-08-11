export interface Item {
    id: string;
    name: string;
}

export type CreateRequestItem = {
    item_detail_id?: string | null;
    item_id?: string;
    item_name?: string;
    item_type?: string;
    item_unit?: string;
    item_detail_description?: string;
    quantity: number;
    reason?: string | null;
    needed_at?: string | null;
};

export interface RequestItem {
    id: number;
    item_detail_id: string;
    quantity: number;
    status: "pending" | "approved" | "completed" | "cancelled";
    reason?: string;
    needed_at?: string | null;

    item: ItemDetail;
}

export interface CreateRequest {
    user_id: string;
    emp_role: string;
    // status?: string;
    items: CreateRequestItem[];
}

export interface ItemDetail {
    id: string;
    description: string;
    item_id: string;
    // ... other fields
}

export interface Request {
    id: string;
    request_number: string;
    status: "pending" | "approved" | "completed" | "cancelled";
    created_at: string;

    request_items: RequestItem[];
}