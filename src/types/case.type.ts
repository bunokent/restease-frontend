import type { Client, ClientPackage } from "@/types/plan.type.ts"
import type { BodyRetrievalRecord } from "@/types/bodyRetrieval.type"
import type { Chapel } from "@/types/chapel.type"
import type { Pagination } from "./shared.types"

/**
 *  =============== ENUMS =======================
 */

export type Sex = "male" | "female"

export type CivilStatus = "single" | "married" | "widow" | "separated"

export type IntermentType = "burial" | "cremation"

export type FuneralCaseStatus = "pending" | "ongoing" | "completed"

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
  id: string
  client_id: string | null
  embalmer_id: string | null
  embalming_status: "pending" | "completed" | null
  completed_at: string | null
  arrived_at: string | null
  f_name: string
  l_name: string
  m_name: string | null
  sex: Sex
  dob: string | null
  place_of_death: string | null
  civil_status: CivilStatus | null
  religion: string | null
  nationality: string | null
  occupation: string | null
  name_of_father: string | null
  mother_maid_name: string | null
  informant_name: string | null
  relationship: string | null
  phone_number: string | null

  client?: Client
  embalmer?: {
    id: string
    f_name: string
    l_name: string
    contact_number: string | null
  } | null
}

export interface FuneralCase {
  id: string
  deceased_profile_id: string
  /** The body retrieval record the case was filed from. */
  body_retrieval_record_id: string | null
  /** The job request linked to this case, e.g. a Cremation request. */
  job_request_id: string | null
  case_number: string
  /** Chapel reserved for the wake, or null when the wake is elsewhere. */
  chapel_id: string | null
  /** Date the wake actually starts; null until staff pick one. */
  wake_start_date: string | null
  /** Wake location; null until the wake is scheduled or a chapel is booked. */
  address: string | null
  interment_date: string | null
  interment_time: string | null
  interment_place: string | null
  /** Null until scheduling sets it from the wake board. */
  interment_type: IntermentType | null
  status: FuneralCaseStatus

  // relationships (only present when loaded)
  deceased_profile?: DeceasedProfile
  body_retrieval_record?: BodyRetrievalRecord | null
  client_package?: ClientPackage
  chapel?: Chapel | null
  interment_assignment?: IntermentAssignment | null
  interment_assignments?: IntermentAssignment[]
}

/**
 *  =============== REQUESTS =======================
 */
export interface NewClientInline {
  name: string // "l_name, f_name, m_name" format
  sex: Sex
  dob: string
  address: string
  contact_number: string
  civil_status: CivilStatus
  email?: string | null
}

export interface NewPackageInline {
  /** ID of the ServicePackage to enroll */
  service_package_id: number
  /** When the service starts; payment start = same day, one-time */
  service_start_date: string
}

export interface CreateFuneralCaseRequest {
  /**
   * The body retrieval record this case is filed from, when one was
   * picked. It owns the deceased profile, which the case reuses instead
   * of creating a new one. Without it the deceased details below are
   * required.
   */
  body_retrieval_record_id?: string | null

  // Deceased Profile — required without a retrieval record, otherwise
  // corrections on top of the record
  f_name?: string | null
  l_name?: string | null
  m_name?: string | null
  sex?: Sex | null
  dob?: string | null
  place_of_death?: string | null
  civil_status?: CivilStatus | null
  religion?: string | null
  nationality?: string | null
  occupation?: string | null
  name_of_father?: string | null
  mother_maid_name?: string | null
  informant_name?: string | null
  relationship?: string | null
  phone_number?: string | null

  // Funeral Case — optional; the wake board schedules all of it later
  address?: string | null
  interment_type?: IntermentType | null
  interment_date?: string | null
  interment_time?: string | null
  interment_place?: string | null

  // Package — mutually exclusive with new_package
  client_package_id?: number | null
  new_package?: NewPackageInline

  /**
   * Upgrade the existing package's casket to a more expensive one. Only
   * applies with `client_package_id`; the package detail is re-priced by
   * replacing the old casket value with the new one.
   */
  casket_id?: number | null

  // Client — inline creation (mutually exclusive with route client)
  new_client?: NewClientInline

  // which beneficiary this case is for (used to mark them deceased)
  beneficiary_id?: number | null
  /**
   * True when the deceased is the client / plan holder themselves — their
   * plan holder status then becomes "deceased".
   */
  is_plan_holder?: boolean
}

/**
 * Replacement of a pending case's casket when the linked casket has run
 * out of stock. The package keeps its price — this is a stock fix, not a
 * paid upgrade.
 */
export interface UpdateCaseCasketPayload {
  casket_id: number
}

/* ============================================================
 * UPDATES — admin edits made from the wake schedule detail view
 * ============================================================ */

export interface UpdateDeceasedProfilePayload {
  f_name: string
  l_name: string
  m_name?: string | null
  sex: Sex
  dob: string
  place_of_death?: string | null
  civil_status?: CivilStatus | null
  religion?: string | null
  nationality?: string | null
  occupation?: string | null
  name_of_father?: string | null
  mother_maid_name?: string | null
  informant_name?: string | null
  relationship?: string | null
  phone_number?: string | null
  interment_type?: IntermentType | null
}

export interface UpdateInternmentPayload {
  /** `YYYY-MM-DD` the wake starts, or null to clear — drives the board's Date column. */
  wake_start_date?: string | null
  /** `YYYY-MM-DD`, or null to clear — may sit in the past for an ongoing wake. */
  interment_date?: string | null
  /** 24-hour `HH:MM` (the API validates `H:i`), or null to clear. */
  interment_time?: string | null
  interment_place?: string | null
  interment_type: IntermentType
  address?: string | null
  /** `null` clears the chapel booking; omitted leaves it unchanged. */
  chapel_id?: string | null
}

/* ============================================================
 * HELPER / OPTIONAL
 * ============================================================ */

export interface FuneralCaseRouteParams {
  client: number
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

/**
 *  =============== WAKE EQUIPMENT =======================
 */

export type EquipmentDispatchStatus =
  | "dispatched"
  | "pending"
  | "partially_returned"
  | "returned"
  | "cancelled";

export interface FuneralCaseEquipmentReturn {
  id: string
  quantity: number
  quantity_damaged: number
  quantity_lost: number
  notes: string | null
  returned_by: FuneralCaseEquipmentDispatcher | null
  returned_at: string | null
  /** Audit trail of every return event (who, when, what condition). */
  return_histories?: ReturnHistory[]
}

export interface FuneralCaseEquipmentDispatcher {
  id: string
  name: string
}

export interface DelivererOption {
  id: string
  name: string
  contact_number: string | null
  /** 'driver' or 'rider' — shown next to the name in the deliverer picker. */
  role: string | null
}

export interface DispatchHistory {
  id: string
  quantity: number
  dispatched_by: FuneralCaseEquipmentDispatcher | null
  dispatched_at: string | null
  client_request_id: string | null
}

export interface ReturnHistory {
  id: string
  quantity: number
  quantity_damaged: number
  quantity_lost: number
  notes: string | null
  returned_by: FuneralCaseEquipmentDispatcher | null
  returned_at: string | null
}

export interface FuneralCaseEquipmentDispatch {
  id: string
  funeral_case_id: string
  item_detail_id: string
  item_name: string | null
  description: string | null
  item_number: string | null
  unit: string | null
  quantity: number
  /** Available stock for this item (helps the custodian decide quantities). */
  stock: number
  /** The quantity before a custodian-requested change, if any. */
  previous_quantity: number | null
  /** True when the quantity differs from the original (custodian changed it). */
  quantity_changed: boolean
  quantity_returned: number
  quantity_damaged: number
  quantity_lost: number
  outstanding_quantity: number
  /** True when any unit of this item was damaged or lost. */
  has_damage_or_loss: boolean
  status: EquipmentDispatchStatus
  status_label: string
  dispatcher?: FuneralCaseEquipmentDispatcher | null
  /** When the request was created (pending rows have no dispatched_at). */
  created_at: string | null
  dispatched_at: string | null
  returned_at: string | null
  /** Custodian feedback when requesting changes. */
  custodian_feedback: string | null
  /** Employee (custodian) who reviewed the request. */
  reviewed_by?: string | null
  /** Employee (custodian) who reviewed the request, when the relation is loaded. */
  reviewer?: FuneralCaseEquipmentDispatcher | null
  /** When the custodian reviewed the request. */
  reviewed_at: string | null
  returns?: FuneralCaseEquipmentReturn[]
  /** Audit trail of every dispatch event (who, when, how many). */
  dispatch_histories?: DispatchHistory[]
}

/** A `fixed` (reusable) item detail that can be dispatched to a wake. */
export interface FixedItemDetail {
  id: string
  name: string | null
  description: string | null
  item_number: string | null
  unit: string | null
  stock: number
  /** How many times this item has been dispatched, across all cases. */
  dispatch_count: number
}

export interface DispatchEquipmentPayload {
  /** Echoed back by the client so a double-submit can be ignored. */
  client_request_id?: string
  /** Employee (driver or rider) who will physically deliver the equipment. */
  dispatched_by: string
  items: { item_detail_id: string; quantity: number }[]
}

export interface ReviewEquipmentPayload {
  /** "approve" or "changes". */
  action: "approve" | "changes"
  /** Required when action is "changes". */
  feedback: string | null
  /** Employee (driver or rider) who will deliver all items for this case. */
  dispatched_by: string | null
  /** Optional quantity overrides when requesting changes. */
  items?: { item_detail_id: string; quantity: number }[]
}

export interface ReturnEquipmentPayload {
  returns: {
    dispatch_id: string
    quantity?: number
    quantity_damaged?: number
    quantity_lost?: number
    notes?: string | null
    /** Employee (driver or rider) who brought the units back. */
    returned_by?: string
  }[]
}

/**
 *  =============== INTERMENT ASSIGNMENT =======================
 */

export type IntermentAssignmentStatus =
  | "assigned"
  | "picked_up"
  | "in_transit"
  | "completed"
  | "failed"
  | "refused";

export interface IntermentAssignmentDriver {
  id: string
  name: string
  contact_number: string | null
}

export interface IntermentAssignmentVehicle {
  id: string
  name: string
  type: string | null
  plate_number: string | null
  status: string | null
}

export interface IntermentAssignment {
  id: string
  funeral_case_id: string
  case_number: string | null
  /** Name of the deceased — shown prominently so the driver knows who they're transporting. */
  deceased_name: string | null
  interment_date: string | null
  interment_time: string | null
  interment_place: string | null
  interment_type: IntermentType | null
  chapel: { name: string; code: string } | null
  driver: IntermentAssignmentDriver | null
  vehicle: IntermentAssignmentVehicle | null
  assigned_by: { id: string; name: string } | null
  confirmed_by: { id: string; name: string } | null
  status: IntermentAssignmentStatus
  assigned_at: string | null
  picked_up_at: string | null
  in_transit_at: string | null
  completed_at: string | null
  completion_notes: string | null
  completion_photo_path: string | null
  completion_photo_url: string | null
  failure_reason: string | null
  created_at: string | null
  updated_at: string | null
}

export interface AssignIntermentPayload {
  driver_id: string
  vehicle_id: string
}

export interface CompleteIntermentPayload {
  completion_notes?: string | null
  completion_photo?: File | Blob | null
}

export interface FailIntermentPayload {
  failure_reason: string
}

export interface RefuseIntermentPayload {
  refusal_reason: string
}

export interface ReassignIntermentPayload {
  reassign_reason?: string | null
}

/**
 *  =============== VEHICLE =======================
 */

export type VehicleStatus = "available" | "in_use" | "maintenance" | "inactive"

export interface Vehicle {
  id: string | number
  name: string
  type: string | null
  plate_number: string | null
  model: string | null
  color: string | null
  status: VehicleStatus
  created_at: string | null
  updated_at: string | null
}

export interface CreateVehiclePayload {
  name: string
  type: string
  plate_number: string
  model?: string | null
  color?: string | null
  status: VehicleStatus
}

export interface UpdateVehiclePayload extends CreateVehiclePayload {}

export interface UpdateVehicleStatusPayload {
  status: VehicleStatus
}

export interface VehicleListResponse {
  data: {
    vehicles: Vehicle[]
  }
  message: string
}

export interface VehicleResponse {
  data: {
    vehicle: Vehicle
  }
  message: string
}

/**
 *  =============== WAKE SCHEDULE BOARD =======================
 */

export interface WakeScheduleEntry {
  id: string
  case_number: string
  /** Date the wake starts (falls back to the case's filing date). */
  date: string | null
  name: string | null
  address: string | null
  chapel: { id: string; name: string; address: string } | null
  internment_type: "burial" | "cremation" | null
  internment_date: string | null
  internment_time: string | null
  internment_place: string | null
  service: string | null
  contact_person: string | null
  contact_number: string | null
  status: FuneralCaseStatus
  interment_assignment: {
    id: string
    status: IntermentAssignmentStatus
    driver: { id: string; name: string } | null
    vehicle: {
      id: string
      name: string
      type: string
      plate_number: string
    } | null
    picked_up_at: string | null
    completed_at: string | null
    completion_photo_path: string | null
    completion_photo_url: string | null
  } | null
}

export interface WakeSchedulePagination extends Pagination {
  data: WakeScheduleEntry[]
}

/**
 *  =============== DAMAGE & LOSS REPORT =======================
 */

export interface DamageLossEntry {
  id: string
  funeral_case_id: string | null
  case_number: string | null
  item_name: string | null
  description: string | null
  item_number: string | null
  unit: string | null
  quantity_damaged: number
  quantity_lost: number
  notes: string | null
  reported_by: string | null
  returned_by: string | null
  returned_at: string | null
}

export interface DamageLossPagination extends Pagination {
  data: DamageLossEntry[]
  /** Totals across every row matching the current filter. */
  totals?: {
    damaged: number
    lost: number
  }
}

/** A single dispatch request as seen by the admin. */
export interface DispatchChangeEntry {
  id: string
  item_name: string | null
  description: string | null
  item_number: string | null
  unit: string | null
  /** Original requested quantity; null when the custodian never changed it. */
  previous_quantity: number | null
  quantity: number
  /** True when the custodian adjusted (or removed) this item. */
  changed: boolean
  status: EquipmentDispatchStatus
  quantity_damaged: number
  quantity_lost: number
  dispatcher_name: string | null
  reviewed_by: string | null
  reviewed_at: string | null
  custodian_feedback: string | null
}

export type DispatchReviewOutcome = "pending" | "changes_requested" | "approved"

/** A funeral case with every dispatch request and its review summary. */
export interface DispatchChangeCase {
  funeral_case_id: string
  case_number: string | null
  deceased_name: string | null
  review_outcome: DispatchReviewOutcome
  dispatch_status: EquipmentDispatchStatus
  dispatch_count: number
  changed_count: number
  /** Total damaged + lost units across this case's dispatches. */
  damage_loss_count: number
  latest_reviewed_at: string | null
  reviewer_name: string | null
  deliverer_name: string | null
  dispatches: DispatchChangeEntry[]
}

export interface DispatchChangePagination extends Pagination {
  data: DispatchChangeCase[]
}

// Additional Expenses
/** Whether an additional expense has been settled by the client. */
export type AdditionalExpenseStatus = "unpaid" | "paid"

/** An extra charge recorded on a funeral case, beyond its service package. */
export interface AdditionalExpense {
  id: string
  funeral_case_id: string
  name: string
  description: string | null
  /** Classifies the charge — `cremation` for third-party cremation, `other`
   *  for everything else. Used to enforce the cremation-expense gate. */
  type: "cremation" | "other"
  amount: number
  status: AdditionalExpenseStatus
  paid_at: string | null
  created_at: string
  updated_at: string
}

export interface CreateAdditionalExpenseRequest {
  name: string
  description?: string | null
  /** `cremation` for a third-party cremation charge, `other` otherwise. */
  type?: "cremation" | "other"
  amount: number
  /** Usually omitted — the API defaults new expenses to `unpaid`. */
  status?: AdditionalExpenseStatus
}

export interface UpdateAdditionalExpenseRequest {
  name?: string
  description?: string | null
  /** `cremation` for a third-party cremation charge, `other` otherwise. */
  type?: "cremation" | "other"
  amount?: number
  status?: AdditionalExpenseStatus
}

export interface AdditionalExpenseListResponse {
  data: { additional_expenses: AdditionalExpense[] }
  message: string
}

export interface AdditionalExpenseResponse {
  data: { additional_expense: AdditionalExpense }
  message: string
}
