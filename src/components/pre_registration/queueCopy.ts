import type { ApplicantType } from "@/types/pre-registration.type"

export interface QueueCopy {
  eyebrow: string
  title: string
  description: string
  searchLabel: string
  searchPlaceholder: string
  refreshLabel: string
  loadErrorTitle: string
  loadErrorDetail: string
  loadingText: string
  emptyDescription: string
  filteredEmptyDescription: string
  approveSuccess: string
  rejectSuccess: string
  approveError: string
  rejectError: string
}

/** Copy shared by the visitor and client review queues. */
export const QUEUE_COPY: Record<ApplicantType, QueueCopy> = {
  visitor: {
    eyebrow: "Review Queue",
    title: "Pre-registrations",
    description:
      "Review visitor registrations, record the initial payment, and approve or reject each request.",
    searchLabel: "Search pre-registrations",
    searchPlaceholder: "Search applicant or package…",
    refreshLabel: "Refresh pre-registrations",
    loadErrorTitle: "Could not load pre-registrations",
    loadErrorDetail: "Failed to load pre-registrations",
    loadingText: "Loading pre-registrations…",
    emptyDescription: "New visitor registrations will appear here.",
    filteredEmptyDescription:
      "No pre-registrations match the current search or filter.",
    approveSuccess: "Pre-registration approved",
    rejectSuccess: "Pre-registration rejected",
    approveError: "Failed to approve pre-registration",
    rejectError: "Failed to reject pre-registration",
  },
  client: {
    eyebrow: "Review Queue",
    title: "Pre-orders",
    description:
      "Review package pre-orders submitted by existing clients, record the initial payment, approve or reject each request, and see client cancellations.",
    searchLabel: "Search pre-orders",
    searchPlaceholder: "Search client or package…",
    refreshLabel: "Refresh pre-orders",
    loadErrorTitle: "Could not load pre-orders",
    loadErrorDetail: "Failed to load pre-orders",
    loadingText: "Loading pre-orders…",
    emptyDescription: "New client package pre-orders will appear here.",
    filteredEmptyDescription: "No pre-orders match the current search or filter.",
    approveSuccess: "Pre-order approved",
    rejectSuccess: "Pre-order rejected",
    approveError: "Failed to approve pre-order",
    rejectError: "Failed to reject pre-order",
  },
}
