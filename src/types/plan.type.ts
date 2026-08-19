
export interface ServicePackage {
    id: number;
    casket_id: number;
    name: string;
    description: string;
    status: 'active' | 'inactive';
    terms: string | null;
    payment_frequency: 'monthly' | 'quarterly' | 'annually' | 'one_time';
    price: number;
    base_price: number;
    inclusions?: ServiceInclusion[];
    created_at?: string;
}

export interface ServiceInclusion {
    id: number;
    service_package_id: number;
    name: string;
    description: string;
    created_at?: string;
}

export interface Client {
    id: number;
    f_name: string;
    l_name: string;
    m_name: string | null;
    sex: 'male' | 'female';
    dob: string;
    address: string;
    contact_number: string;
    civil_status: 'single' | 'Married' | 'Widowed';
    status: 'Active' | 'Inactive';
    created_at?: string;
    packages?: ClientPackageDetail[];
}

export interface ClientPackage {
    id: number;
    service_package_id: number;
    quantity: number;
    status: 'active' | 'suspended' | 'transferred';
    service_package?: ServicePackage;
    created_at?: string;
}

export interface ClientPackageDetail {
    id: number;
    client_package_id: number;
    client_id: number;
    mode_of_payment: 'monthly' | 'annually' | 'quarterly' | 'one_time_payment';
    start_date: string;
    end_date: string;
    created_at?: string;
    client_package?: ClientPackage;
    beneficiaries?: Beneficiary[];
}

export interface Beneficiary {
    id: number;
    client_package_detail_id: number;
    name: string;
    birthdate: string;
    relationship: string;
    created_at?: string;
}

export interface CreateClientRequest {
    // Client
    f_name: string;
    l_name: string;
    m_name?: string | null;
    sex: 'male' | 'female';
    dob: string;
    address: string;
    contact_number: string;
    civil_status: 'single' | 'married' | 'widowed';
    status: 'active' | 'inactive';

    // Package
    service_package_id: number;
    quantity: number;
    mode_of_payment: 'monthly' | 'annually' | 'quarterly' | 'one_time_payment';
    start_date: string;
    end_date?: string | null;

    // Beneficiaries
    beneficiaries: {
        name: string;
        beneficiary_birthdate: string;
        beneficiary_relationship: string;
    }[];
}

export interface UpdateClientRequest {
  // Client fields
  f_name: string
  l_name: string
  m_name?: string | null
  sex: 'male' | 'female'
  dob: string
  address: string
  contact_number: string
  civil_status: 'single' | 'married' | 'widowed'
  status: 'active' | 'inactive'
  // Package fields
  service_package_id?: number
  quantity?: number
  mode_of_payment?: 'monthly' | 'annually' | 'quarterly' | 'one_time_payment'
  start_date?: string
  end_date?: string | null
  // Beneficiaries
  beneficiaries?: {
    id?: number
    name: string
    beneficiary_birthdate: string
    beneficiary_relationship: string
  }[]
}

// API Response wrapper
export interface ApiResponse<T> {
    data: T;
    message: string;
}