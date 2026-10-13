import type { Transport } from "@/types/transport.type";

export interface Item {
    id: string;
    name: string;
}

export interface ItemDetail {
    id: string;
    description: string;
    item_id: string;
    item: Item;
}

/* ============================================================
 * Create request — discriminated union, matches the 3 backend branches
 * ============================================================ */

// Branch 1: new item + new detail
export type CreateRequestItemNew = {
    is_new_item: true;
    item_name: string;
    item_type: string;
    item_unit: string;
    item_detail_description: string;
    quantity: number;
    reason?: string | null;
    needed_at?: string | null;
};

// Branch 2: existing item + new detail
export type CreateRequestItemNewDetail = {
    is_new_item: false;
    item_id: string;
    item_detail_description: string;
    quantity: number;
    reason?: string | null;
    needed_at?: string | null;
};

// Branch 3: existing item + existing detail
export type CreateRequestItemExisting = {
    is_new_item: false;
    item_id: string | null;
    item_detail_id: string | null;
    quantity: number;
    reason?: string | null;
    needed_at?: string | null;
};

export type CreateRequestItem =
    | CreateRequestItemNew
    | CreateRequestItemNewDetail
    | CreateRequestItemExisting;

export interface CreateRequest {
    user_id: string;
    emp_role: string;
    items: CreateRequestItem[];
}

/* ============================================================
 * API responses
 * ============================================================ */

export type RequestItemStatus =
    | "pending"
    | "approved"
    | "declined"
    | "cancelled"
    | "completed";

export interface RequestItem {
    id: number;
    item_detail_id: string;
    quantity: number;
    status: RequestItemStatus;
    reason?: string;
    needed_at?: string;
    image_path?: string | null;
    image_url?: string | null;

    item_detail: ItemDetail;
    request_item_updates?: RequestItemUpdate[]; 
}

export interface RequestItemUpdate {
    id?: number;
    request_item_id: number;
    edited_by: string;
    item_detail_id: string | null;
    item_detail_description?: string | null;
    quantity: string | number;
    status: RequestItemStatus;
    reason: string | null;
    needed_at: string;
    image_path?: string | null;
    image_url?: string | null;
    created_at: string;

    item_detail?: ItemDetail
}

export interface Request {
    id: string;
    request_number: string;
    status: RequestItemStatus;
    created_at: string;

    request_items: RequestItem[];

    // Dispatches (transports) tied to this request, present when loaded.
    transports?: Transport[];
}

/* ============================================================
 * Job request types 
 * ============================================================ */
export interface JobType {
    id: number;
    name: string;
    created_at?: string;
}

export interface CreateJobRequest {
    user_id: string;
    job_type_id: number;
    emp_role: string;
    description: string;
    needed_at?: string | null;
}

export interface JobRequest {
    id: string;
    employee_id: string;
    emp_role: string;
    job_type_id: number;
    job_type?: {
        id: number;
        name: string;
    };
    description: string;
    status: 'pending' | 'approved' | 'disapproved' | 'cancelled' | 'completed';
    needed_at: string | null;
    created_at: string;
}

export interface UpdateJobRequest {
    job_type_id: number;
    description: string;
    needed_at?: string | null;
    emp_role: string;
    status?: 'pending' | 'approved' | 'disapproved' | 'cancelled' | 'completed';
}

// REQUEST TYPES
// export type EditableItem = {
//     id?: string | number;
//     item_id: string;
//     item_detail_id: string;
//     quantity: number;
//     reason: string;
//     needed_at: string | null;
//     isNew?: boolean;
//     tempId?: string;
//     isOtherItem?: boolean;
//     isOtherDetail?: boolean;
//     item_name?: string;
//     item_type?: string;
//     item_unit?: string;
//     item_detail_description?: string;
// };

/* ============================================================
 * Update / edit payloads (kept for edit flows)
 * ============================================================ */

export interface UpdateRequestItemPayload {
    item_detail_id: string | null;
    item_id?: string | null; 
    is_new_item?: boolean;             
    item_name?: string;                      
    item_type?: string;
    item_unit?: string;
    item_detail_description?: string;       
    quantity: number;
    reason?: string | null;
    needed_at?: string | null;

    image?: File | null;
    remove_image?: boolean;
}

export interface AddRequestItemPayload extends UpdateRequestItemPayload {}

export interface CancelRequestItemPayload {
    reason?: string | null;
}