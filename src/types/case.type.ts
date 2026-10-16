import type { Client, ClientPackage } from "@/types/plan.type.ts"
import type { Pagination } from "./shared.types"


/**
 *  =============== ENUMS =======================
 */

export type Sex = 'male' | 'female';

export type CivilStatus =
    | 'single'
    | 'married'
    | 'widow'
    | 'separated';

export type IntermentType = 'burial' | 'cremation';

export type FuneralCaseStatus = 'pending' | 'ongoing' | 'completed';

export type PaymentMethod =
    | "cash"
    | "gcash"
    | "bank_transfer"
    | "card"
    | "check"

/**
 *  =============== BASE TYPE =======================
 */

export interface DeceasedProfile {
    id: string;                    
    client_id: string | null;
    f_name: string;
    l_name: string;
    m_name: string | null;
    sex: Sex;
    dob: string | null;                   
    place_of_death: string | null;
    civil_status: CivilStatus | null;
    religion: string | null;
    nationality: string | null;
    occupation: string | null;
    name_of_father: string | null;
    mother_maid_name: string | null;
    informant_name: string | null;
    relationship: string | null;
    phone_number: string | null;         

    client?: Client;
}

export interface FuneralCase {
    id: string;                   
    deceased_profile_id: string;   
    case_number: string;
    interment_date: string | null;
    interment_time: string | null;
    interment_place: string | null;
    interment_type: IntermentType;
    status: FuneralCaseStatus;

    // relationships (only present when loaded)
    deceased_profile?: DeceasedProfile;
    client_package?: ClientPackage;
}

/**
 *  =============== REQUESTS =======================
 */
export interface NewClientInline {
    name: string;                 // "l_name, f_name, m_name" format
    sex: Sex;
    dob: string;
    address: string;
    contact_number: string;
    civil_status: CivilStatus;
    email?: string | null;
}

export interface NewPackageInline {
    /** ID of the ServicePackage to enroll */
    service_package_id: number
    /** When the service starts; payment start = same day, one-time */
    service_start_date: string
}

export interface CreateFuneralCaseRequest {
    // Deceased Profile — required
    f_name: string;
    l_name: string;
    sex: Sex;
    dob: string;

    // Deceased Profile — optional
    m_name?: string | null;
    place_of_death?: string | null;
    civil_status?: CivilStatus | null;
    religion?: string | null;
    nationality?: string | null;
    occupation?: string | null;
    name_of_father?: string | null;
    mother_maid_name?: string | null;
    relationship?: string | null;

    // Funeral Case — required
    interment_type: IntermentType;

    // Funeral Case — optional
    interment_date?: string | null;
    interment_time?: string | null;
    interment_place?: string | null;

    // Package — mutually exclusive with new_package
    client_package_id?: number | null;
    new_package?: NewPackageInline;

    // Client — inline creation (mutually exclusive with route client)
    new_client?: NewClientInline;

    // which beneficiary this case is for (used to mark them deceased)
    beneficiary_id?: number | null;
    is_plan_holder?: boolean
}

/* ============================================================
 * HELPER / OPTIONAL
 * ============================================================ */

export interface FuneralCaseRouteParams {
    client: number;                
}

export type CardType = "visa" | "mastercard" | "jcb" | "other"

export interface ApproveFuneralCasePayload {
    payment_method: PaymentMethod
    payment_date: string | null
    account_name: string | null
    reference_number: string | null
    bank_name: string | null
    card_type: CardType | null
    check_number: string | null
    check_date: string | null
    notes: string | null
}

export interface FuneralCaseStats {
  total: number
  completed: number
  ongoing: number
  pending: number
}

export interface FuneralCasePagination extends Pagination {
  data: FuneralCase[]
  stats?: FuneralCaseStats
}