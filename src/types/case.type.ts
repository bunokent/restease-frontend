import type { Client, ClientPackage } from "@/types/plan.type.ts"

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

/**
 *  =============== BASE TYPE =======================
 */

export interface DeceasedProfile {
    id: string;                    
    client_id: number;
    f_name: string;
    l_name: string;
    m_name: string | null;
    sex: Sex;
    dob: string;                   
    place_of_death: string | null;
    civil_status: CivilStatus | null;
    religion: string | null;
    nationality: string | null;
    occupation: string | null;
    name_of_father: string | null;
    mother_maid_name: string | null;
    informant_name: string;
    relationship: string | null;
    phone_number: string;         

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
    client_package_id?: number | null
    interment_date?: string | null;  
    interment_time?: string | null;   
    interment_place?: string | null;

    new_package?: NewPackageInline
}

/* ============================================================
 * HELPER / OPTIONAL
 * ============================================================ */

export interface FuneralCaseRouteParams {
    client: number;                
}