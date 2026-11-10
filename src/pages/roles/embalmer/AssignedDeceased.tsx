import { useEffect, useState } from "react"
import { useLoaderData, useRevalidator } from "react-router-dom"
import { toast } from "sonner"
import { RefreshCw, Search, UserCheck } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import {
    completeEmbalming,
    fetchEmbalmerDeceasedProfiles,
} from "@/services/bodyRetrieval.service"
import type { DeceasedProfile } from "@/types/case.type"

/* ============================================================
 * LOADER
 * ============================================================ */

export const assignedDeceasedLoader = async () => {
    try {
        const profiles = await fetchEmbalmerDeceasedProfiles("")
        return { profiles }
    } catch (error) {
        console.error("Failed to load assigned deceased profiles:", error)
        throw new Error("Failed to load assigned deceased profiles")
    }
}

/* ============================================================
 * PAGE
 * ============================================================ */

const formatDate = (value?: string | null) => {
    if (!value) return "—"
    const d = new Date(value)
    if (isNaN(d.getTime())) return "—"
    return d.toLocaleDateString("en-PH", {
        year: "numeric",
        month: "short",
        day: "numeric",
    })
}

const statusVariant = (status?: string | null) => {
    switch (status) {
        case "completed":
            return "default"
        case "pending":
            return "outline"
        default:
            return "secondary"
    }
}

const AssignedDeceased = () => {
    const loaded = useLoaderData() as {
        profiles: {
            data: DeceasedProfile[]
            stats?: Record<string, unknown>
        }
    }
    const { revalidate } = useRevalidator()

    const [profiles, setProfiles] = useState<DeceasedProfile[]>(
        loaded.profiles?.data ?? []
    )

    const [openComplete, setOpenComplete] = useState(false)
    const [completingId, setCompletingId] = useState<string | null>(null)
    const [completing, setCompleting] = useState(false)

    const searchTerm: string = ""
    const [inputValue, setInputValue] = useState<string>(searchTerm)

    useEffect(() => {
        setInputValue(searchTerm)
    }, [searchTerm])

    useEffect(() => {
        setProfiles(loaded.profiles?.data ?? [])
    }, [loaded.profiles?.data])

    const handleRefresh = async () => {
        await revalidate()
        toast.success("Assigned profiles refreshed")
    }

    const handleComplete = (id: string) => {
        setCompletingId(id)
        setOpenComplete(true)
    }

    const handleConfirmComplete = async () => {
        if (!completingId) return
        setCompleting(true)
        try {
            await completeEmbalming(completingId)
            toast.success("Embalming marked as completed.")
            setOpenComplete(false)
            setCompletingId(null)
            await revalidate()
        } catch (error: any) {
            toast.error(
                error.response?.data?.message ??
                error.response?.data?.errors?.embalming_status?.[0] ??
                "Failed to complete embalming"
            )
        } finally {
            setCompleting(false)
        }
    }

    const filtered = profiles.filter((p) => {
        if (!searchTerm) return true
        const term = searchTerm.toLowerCase()
        return (
            p.f_name.toLowerCase().includes(term) ||
            p.l_name.toLowerCase().includes(term)
        )
    })

    const pendingCount = profiles.filter(
        (p) => p.embalming_status === "pending"
    ).length
    const completedCount = profiles.filter(
        (p) => p.embalming_status === "completed"
    ).length

    return (
        <div className="flex h-full flex-col gap-4 p-5">
            {/* ---------- Page header ---------- */}
            <div className="relative overflow-hidden rounded-2xl border bg-gradient-to-br from-muted/60 via-background to-background p-6 sm:p-8">
                <div
                    aria-hidden
                    className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-primary opacity-20 blur-3xl"
                />

                <div className="relative flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-3">
                        <div>
                            <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
                                Embalming
                            </p>
                            <h1 className="mt-1 flex items-center gap-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                                <UserCheck className="h-7 w-7 text-primary sm:h-8 sm:w-8" />
                                Assigned Deceased
                            </h1>
                        </div>
                        <p className="max-w-xl text-sm text-muted-foreground">
                            Deceased profiles assigned to you for embalming.
                            Mark each one completed when the embalming is done.
                        </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                        <Button
                            variant="outline"
                            size="icon"
                            onClick={handleRefresh}
                            aria-label="Refresh assigned deceased"
                        >
                            <RefreshCw className="h-4 w-4" />
                        </Button>
                    </div>
                </div>
            </div>

            {/* ---------- Stats ---------- */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-2 rounded-lg border bg-card px-3 py-2">
                        <div className="flex h-8 w-8 items-center justify-center rounded-md bg-blue-500/10 text-blue-500">
                            <UserCheck className="h-4 w-4" />
                        </div>
                        <div className="leading-tight">
                            <p className="text-sm font-semibold tabular-nums">
                                {profiles.length}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                                Assigned
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2 rounded-lg border bg-card px-3 py-2">
                        <div className="flex h-8 w-8 items-center justify-center rounded-md bg-amber-500/10 text-amber-500">
                            <UserCheck className="h-4 w-4" />
                        </div>
                        <div className="leading-tight">
                            <p className="text-sm font-semibold tabular-nums">
                                {pendingCount}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                                Pending
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2 rounded-lg border bg-card px-3 py-2">
                        <div className="flex h-8 w-8 items-center justify-center rounded-md bg-emerald-500/10 text-emerald-500">
                            <UserCheck className="h-4 w-4" />
                        </div>
                        <div className="leading-tight">
                            <p className="text-sm font-semibold tabular-nums">
                                {completedCount}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                                Completed
                            </p>
                        </div>
                    </div>
                </div>

                <div className="flex w-full items-center gap-2 sm:w-auto">
                    <div className="relative flex-1 sm:w-72">
                        <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            placeholder="Search by deceased name…"
                            value={inputValue}
                            onChange={(e) => setInputValue(e.target.value)}
                            className="pl-8"
                        />
                    </div>
                </div>
            </div>

            {/* ---------- Table ---------- */}
            <div className="min-h-0 flex-1 overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                    <thead>
                        <tr className="text-left text-[11px] uppercase tracking-wider text-muted-foreground border-b">
                            <th className="pb-3 pr-4">Deceased</th>
                            <th className="pb-3 pr-4">Date of Death</th>
                            <th className="pb-3 pr-4">Arrived</th>
                            <th className="pb-3 pr-4 text-right">Status</th>
                            <th className="pb-3 pr-4 text-right">Completed At</th>
                            <th className="pb-3 pr-4 text-right">Action</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y">
                        {filtered.length === 0 ? (
                            <tr>
                                <td colSpan={6} className="py-8 text-center text-muted-foreground">
                                    No assigned deceased profiles.
                                </td>
                            </tr>
                        ) : (
                            filtered.map((profile) => (
                                <tr
                                    key={profile.id}
                                    className="group border-b hover:bg-muted/50 transition-colors"
                                >
                                    <td className="pb-4 pr-4">
                                        <div className="min-w-0">
                                            <p className="text-sm font-semibold truncate">
                                                {profile.f_name} {profile.l_name}
                                            </p>
                                            {profile.place_of_death && (
                                                <p className="text-xs text-muted-foreground truncate">
                                                    {profile.place_of_death}
                                                </p>
                                            )}
                                        </div>
                                    </td>
                                    <td className="pb-4 pr-4">
                                        <span className="text-xs text-muted-foreground">
                                            {formatDate(profile.dob)}
                                        </span>
                                    </td>
                                    <td className="pb-4 pr-4">
                                        <span className="text-xs text-muted-foreground">
                                            {formatDate(profile.arrived_at)}
                                        </span>
                                    </td>
                                    <td className="pb-4 pr-4 text-right">
                                        <Badge variant={statusVariant(profile.embalming_status)}>
                                            {profile.embalming_status
                                                ? profile.embalming_status.charAt(0).toUpperCase() +
                                                  profile.embalming_status.slice(1)
                                                : "—"}
                                        </Badge>
                                    </td>
                                    <td className="pb-4 pr-4 text-right">
                                        <span className="text-xs text-muted-foreground">
                                            {profile.completed_at
                                                ? formatDate(profile.completed_at)
                                                : "—"}
                                        </span>
                                    </td>
                                    <td className="pb-4 pr-4 text-right">
                                        {profile.embalming_status === "pending" ? (
                                            <Button
                                                type="button"
                                                size="sm"
                                                onClick={() =>
                                                    handleComplete(profile.id)
                                                }
                                                disabled={completing}
                                            >
                                                Mark Completed
                                            </Button>
                                        ) : (
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                disabled
                                            >
                                                Completed
                                            </Button>
                                        )}
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* ---------- Confirm Complete Modal ---------- */}
            <Dialog
                open={openComplete}
                onOpenChange={setOpenComplete}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Complete Embalming</DialogTitle>
                        <DialogDescription>
                            Mark embalming as completed for this deceased?
                            This cannot be undone.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setOpenComplete(false)}
                            disabled={completing}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            onClick={handleConfirmComplete}
                            disabled={completing}
                        >
                            {completing ? "Completing…" : "Complete"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}

export default AssignedDeceased
