import { useCallback, useEffect, useMemo, useState } from "react"
import { toast } from "sonner"
import ReviewDialog from "@/components/pre_registration/ReviewDialog"
import ReviewHeader from "@/components/pre_registration/ReviewHeader"
import ReviewTableList from "@/components/pre_registration/ReviewTableList"
import { QUEUE_COPY } from "@/components/pre_registration/queueCopy"
import { extractApiError } from "@/lib/apiError"
import {
    approvePreRegistration,
    fetchPreRegistration,
    fetchPreRegistrations,
    rejectPreRegistration,
} from "@/services/pre-registration.service"
import type {
    ApplicantType,
    ApprovePreRegistrationRequest,
    PreRegistration,
    PreRegistrationCounts,
} from "@/types/pre-registration.type"

interface Props {
    /** Visitor pre-registrations or client pre-orders. */
    applicantType: ApplicantType
}

export default function PreRegistrationReviewIndex({ applicantType }: Props) {
    const copy = QUEUE_COPY[applicantType]
    const [status, setStatus] = useState<string>("pending")
    const [searchTerm, setSearchTerm] = useState("")
    const [items, setItems] = useState<PreRegistration[]>([])
    const [counts, setCounts] = useState<PreRegistrationCounts | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    const [selected, setSelected] = useState<PreRegistration | null>(null)
    const [detailsLoading, setDetailsLoading] = useState(false)
    const [busy, setBusy] = useState(false)

    const load = useCallback(async () => {
        setLoading(true)
        setError(null)
        try {
            const response = await fetchPreRegistrations(status, applicantType)
            setItems(response.pre_registrations)
            setCounts(response.counts ?? null)
        } catch (err) {
            setError(extractApiError(err, copy.loadErrorDetail))
        } finally {
            setLoading(false)
        }
    }, [status, applicantType, copy.loadErrorDetail])

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        load()
    }, [load])

    const visibleItems = useMemo(() => {
        const query = searchTerm.trim().toLowerCase()
        if (!query) return items

        return items.filter((item) =>
            [
                item.applicant_name,
                item.email,
                item.contact_number,
                item.service_package?.name,
            ]
                .filter(Boolean)
                .some((value) => String(value).toLowerCase().includes(query))
        )
    }, [items, searchTerm])

    const openReview = async (item: PreRegistration) => {
        setSelected(item)
        setDetailsLoading(true)
        try {
            setSelected(await fetchPreRegistration(item.id))
        } catch (err) {
            toast.error(extractApiError(err, copy.loadErrorDetail))
            setSelected(null)
        } finally {
            setDetailsLoading(false)
        }
    }

    const handleApprove = async (payload: ApprovePreRegistrationRequest) => {
        if (!selected) return
        setBusy(true)
        try {
            await approvePreRegistration(selected.id, payload)
            toast.success(copy.approveSuccess)
            setSelected(null)
            await load()
        } catch (err) {
            toast.error(extractApiError(err, copy.approveError))
        } finally {
            setBusy(false)
        }
    }

    const handleReject = async (reason: string) => {
        if (!selected) return
        setBusy(true)
        try {
            await rejectPreRegistration(selected.id, { rejection_reason: reason })
            toast.success(copy.rejectSuccess)
            setSelected(null)
            await load()
        } catch (err) {
            toast.error(extractApiError(err, copy.rejectError))
        } finally {
            setBusy(false)
        }
    }

    const clearFilters = () => {
        setStatus("pending")
        setSearchTerm("")
    }

    return (
        <div className="h-full p-5">
            <ReviewHeader
                applicantType={applicantType}
                counts={counts}
                status={status}
                onStatusChange={setStatus}
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                isLoading={loading}
                onRefresh={load}
            />

            <ReviewTableList
                applicantType={applicantType}
                items={visibleItems}
                status={status}
                searchTerm={searchTerm}
                loading={loading}
                error={error}
                onRetry={load}
                onClearFilters={clearFilters}
                onReview={openReview}
            />

            <ReviewDialog
                key={selected?.id ?? "closed"}
                open={selected !== null}
                onOpenChange={(open) => {
                    if (!open) setSelected(null)
                }}
                preRegistration={selected}
                loading={detailsLoading}
                busy={busy}
                onApprove={handleApprove}
                onReject={handleReject}
            />
        </div>
    )
}
