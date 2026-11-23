import { useEffect, useState } from "react"
import { ClipboardList, Loader2, PackagePlus } from "lucide-react"
import { Link } from "react-router-dom"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { extractApiError } from "@/lib/apiError"
import { fetchMyPreRegistrations } from "@/services/pre-registration.service"
import type { PreRegistration, PreRegistrationStatus } from "@/types/pre-registration.type"

const STATUS_STYLES: Record<PreRegistrationStatus, string> = {
    pending: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200",
    approved: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200",
    rejected: "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200",
}

export default function ClientPreOrders() {
    const [items, setItems] = useState<PreRegistration[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        const load = async () => {
            try {
                setItems(await fetchMyPreRegistrations())
            } catch (err) {
                setError(extractApiError(err, "Failed to load pre-orders"))
            } finally {
                setLoading(false)
            }
        }
        load()
    }, [])

    return (
        <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">My pre-orders</h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Track package requests you submitted for staff review.
                    </p>
                </div>
                <Button render={<Link to="/client/packages" />}>
                    <PackagePlus className="mr-2 h-4 w-4" /> Pre-order a package
                </Button>
            </div>

            {loading && (
                <div className="flex items-center justify-center py-16 text-muted-foreground">
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading pre-orders...
                </div>
            )}

            {!loading && error && (
                <Card className="border-destructive/40 bg-destructive/5">
                    <CardContent className="py-8 text-center text-sm text-destructive">{error}</CardContent>
                </Card>
            )}

            {!loading && !error && items.length === 0 && (
                <Card>
                    <CardContent className="flex flex-col items-center gap-2 py-14 text-center">
                        <ClipboardList className="h-10 w-10 text-muted-foreground" />
                        <p className="font-medium">No pre-orders yet</p>
                        <p className="text-sm text-muted-foreground">
                            Browse our service packages and submit a pre-order whenever you are ready.
                        </p>
                    </CardContent>
                </Card>
            )}

            {!loading && !error && items.length > 0 && (
                <div className="grid gap-3 md:grid-cols-2">
                    {items.map((item) => (
                        <Card key={item.id}>
                            <CardHeader className="pb-2">
                                <div className="flex items-start justify-between gap-3">
                                    <CardTitle className="text-base">
                                        {item.service_package?.name ?? "Service package"}
                                    </CardTitle>
                                    <Badge className={STATUS_STYLES[item.status]}>{item.status}</Badge>
                                </div>
                            </CardHeader>
                            <CardContent className="space-y-1 text-sm text-muted-foreground">
                                <p>
                                    Submitted {item.created_at} ·{" "}
                                    {item.payment_frequency === "monthly"
                                        ? `Monthly for ${item.installment_term} year(s)`
                                        : "One-time payment"}
                                </p>
                                {item.status === "rejected" && item.rejection_reason && (
                                    <p className="text-destructive">Reason: {item.rejection_reason}</p>
                                )}
                                {item.status === "approved" && (
                                    <p className="text-emerald-700 dark:text-emerald-300">
                                        Approved — the package is now in your account.
                                    </p>
                                )}
                                {item.status === "pending" && (
                                    <p>Our staff will contact you after reviewing this request.</p>
                                )}
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    )
}
