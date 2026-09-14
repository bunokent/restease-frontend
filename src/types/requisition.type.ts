export interface Item {
    id: string;
    name: string;
}

export type CreateRequestItem = {
    is_new_item?: boolean;  
    item_detail_id?: string | null;
    item_id?: string | null;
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

    item_detail: ItemDetail;
    updates?: RequestItemUpdate[]; 
}

export interface RequestItemUpdate {
    id?: number;
    request_item_id: number;
    edited_by: string;
    item_detail_id: string | null;
    item_detail_description?: string | null;
    quantity: string | number;
    status: "pending" | "approved" | "completed" | "cancelled";
    reason: string | null;
    needed_at: string | null;
    created_at: string;
}

export interface CreateRequest {
    user_id: string;
    emp_role: string;
    items: CreateRequestItem[];
}

export interface ItemDetail {
    id: string;
    description: string;
    item_id: string;
    item: Item;
}

export interface Request {
    id: string;
    request_number: string;
    status: "pending" | "approved" | "completed" | "cancelled";
    created_at: string;

    request_items: RequestItem[];
}

// =============== Job Request Types ==============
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
export type EditableItem = {
    id?: string | number;
    item_id: string;
    item_detail_id: string;
    quantity: number;
    reason: string;
    needed_at: string | null;
    isNew?: boolean;
    tempId?: string;
    isOtherItem?: boolean;
    isOtherDetail?: boolean;
    item_name?: string;
    item_type?: string;
    item_unit?: string;
    item_detail_description?: string;
};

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
}

export interface AddRequestItemPayload extends UpdateRequestItemPayload {}

export interface CancelRequestItemPayload {
    reason?: string | null;
}