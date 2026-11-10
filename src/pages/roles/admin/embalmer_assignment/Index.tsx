import { useEffect, useState } from "react"
import {
    useLoaderData,
    useRevalidator,
    useSearchParams,
} from "react-router-dom"
import { toast } from "sonner"
import {
    Plus,
    RefreshCw,
    Search,
    UserCheck,
    UserX,
    ChevronLeft,
    ChevronRight,
} from "lucide-react"

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import {
    assignEmbalmer,
    fetchDeceasedProfilesForAssignment,
    fetchEmbalmers,
} from "@/services/bodyRetrieval.service"
import type { DeceasedProfile } from "@/types/case.type"
import type { EmbalmerOption } from "@/types/bodyRetrieval.type"
import { cn } from "@/lib/utils"
import { formatPersonName } from "@/lib/name_formatter"

/* ============================================================
 * LOADER
 * ============================================================ */

export const embalmerAssignmentLoader = async ({ request }: { request: Request }) => {
    try {
        const url = new URL(request.url)
        const searchParams = url.searchParams
        const page = searchParams.get("page") ?? "1"
        const per_page = searchParams.get("per_page") ?? "10"
        const search = searchParams.get("search") ?? ""
        const sort = searchParams.get("sort") ?? "l_name"
        const direction = searchParams.get("direction") ?? "asc"

        const [profiles, embalmers] = await Promise.all([
            fetchDeceasedProfilesForAssignment({
                page: Number(page),
                per_page: Number(per_page),
                search: search || undefined,
                sort,
                direction,
            }),
            fetchEmbalmers(),
        ])
        return {
            profiles,
            embalmers,
        }
    } catch (error) {
        console.error("Failed to load embalmer assignments:", error)
        throw new Error("Failed to load embalmer assignments")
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

const Index = () => {
    const loaded = useLoaderData() as {
        profiles: {
            data: DeceasedProfile[]
            pagination?: {
                current_page: number
                last_page: number
                per_page: number
                total: number
                from: number | null
                to: number | null
            }
            stats?: Record<string, unknown>
        }
        embalmers: EmbalmerOption[]
    }
    const { revalidate } = useRevalidator()
    const [searchParams, setSearchParams] = useSearchParams()

    const [profiles, setProfiles] = useState<DeceasedProfile[]>(
        loaded.profiles.data ?? []
    )
    const { embalmers } = loaded

    const pagination = loaded.profiles.pagination ?? {
        current_page: 1,
        last_page: 1,
        per_page: 10,
        total: 0,
        from: null,
        to: null,
    }

    const searchTerm = searchParams.get("search") ?? ""
    const sort = searchParams.get("sort") ?? "l_name"
    const direction = searchParams.get("direction") ?? "asc"
    const [inputValue, setInputValue] = useState(searchTerm)

    useEffect(() => {
        setInputValue(searchTerm)
    }, [searchTerm])

    useEffect(() => {
        setProfiles(loaded.profiles.data ?? [])
    }, [loaded.profiles.data, loaded.profiles.pagination])

    const isLoading = false

    const [openAssign, setOpenAssign] = useState(false)
    const [assigning, setAssigning] = useState(false)
    const [selectedProfile, setSelectedProfile] =
        useState<DeceasedProfile | null>(null)
    const [assignForm, setAssignForm] = useState<{
        embalmer_id: string | null
    }>({ embalmer_id: null })

    /* ---------- Search ---------- */
    const commitFilters = (updates: Record<string, string>) => {
        const next = new URLSearchParams(searchParams)
        next.set("page", "1")
        for (const [key, value] of Object.entries(updates)) {
            if (value === "") {
                next.delete(key)
            } else {
                next.set(key, value)
            }
        }
        setSearchParams(next, { replace: true })
    }

    const handleSearchSubmit = () => {
        commitFilters({ search: inputValue.trim() })
    }

    const handleClearSearch = () => {
        setInputValue("")
        commitFilters({ search: "" })
    }

    const handleSortChange = (nextSort: string) => {
        const nextDirection = sort === nextSort && direction === "asc" ? "desc" : "asc"
        const next = new URLSearchParams(searchParams)
        next.set("page", "1")
        next.set("sort", nextSort)
        next.set("direction", nextDirection)
        setSearchParams(next, { replace: true })
    }

    const handlePageChange = (page: number) => {
        const next = new URLSearchParams(searchParams)
        next.set("page", String(page))
        setSearchParams(next, { replace: true })
    }

    const handleRefresh = async () => {
        await revalidate()
        toast.success("Embalmer assignments refreshed")
    }

    const openAssignModal = (profile: DeceasedProfile) => {
        setSelectedProfile(profile)
        setAssignForm({ embalmer_id: profile.embalmer_id ?? null })
        setOpenAssign(true)
    }

    const handleAssign = async () => {
        if (!selectedProfile) return
        setAssigning(true)
        try {
            await assignEmbalmer(selectedProfile.id, assignForm.embalmer_id)
            toast.success(
                assignForm.embalmer_id
                    ? "Embalmer assigned successfully."
                    : "Embalmer unassigned."
            )
            setOpenAssign(false)
            setSelectedProfile(null)
            await revalidate()
        } catch (error: any) {
            toast.error(
                error.response?.data?.message ??
                error.response?.data?.errors?.embalmer_id?.[0] ??
                "Failed to assign embalmer"
            )
        } finally {
            setAssigning(false)
        }
    }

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
                                Operations
                            </p>
                            <h1 className="mt-1 flex items-center gap-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                                <UserCheck className="h-7 w-7 text-primary sm:h-8 sm:w-8" />
                                Embalmer Assignment
                            </h1>
                        </div>
                        <p className="max-w-xl text-sm text-muted-foreground">
                            Assign an embalmer to deceased profiles. Embalming
                            starts as pending and can be re-assigned until the
                            embalmer marks it completed.
                        </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                        <Button
                            variant="outline"
                            size="icon"
                            onClick={handleRefresh}
                            disabled={isLoading}
                            aria-label="Refresh embalmer assignments"
                        >
                            <RefreshCw
                                className={cn("h-4 w-4", isLoading && "animate-spin")}
                            />
                        </Button>
                    </div>
                </div>
            </div>

            {/* ---------- Search ---------- */}
            <div className="flex w-full items-center gap-2 sm:w-auto">
                <div className="relative flex-1 sm:w-72">
                    <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        placeholder="Search by deceased name or embalmer…"
                        value={inputValue}
                        onChange={(e) => setInputValue(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === "Enter") handleSearchSubmit()
                            if (e.key === "Escape") handleClearSearch()
                        }}
                        className="pl-8"
                    />
                </div>
                <Button
                    variant="outline"
                    size="sm"
                    onClick={handleSearchSubmit}
                >
                    Search
                </Button>
                {searchTerm && (
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleClearSearch}
                    >
                        Clear
                    </Button>
                )}
            </div>

            {/* ---------- Table ---------- */}
            <div className="min-h-0 flex-1 overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                    <thead>
                        <tr className="text-left text-[11px] uppercase tracking-wider text-muted-foreground border-b">
                            <th
                                className="pb-3 pr-4 cursor-pointer select-none group"
                                onClick={() => handleSortChange("f_name")}
                            >
                                <div className="flex items-center gap-1">
                                    Deceased Profile
                                    {sort === "f_name" && (
                                        <span className={direction === "asc" ? "text-primary" : "text-muted-foreground"}>
                                            {direction === "asc" ? "▲" : "▼"}
                                        </span>
                                    )}
                                </div>
                            </th>
                            <th
                                className="pb-3 pr-4 cursor-pointer select-none group"
                                onClick={() => handleSortChange("embalmer_id")}
                            >
                                <div className="flex items-center gap-1">
                                    Assigned Embalmer
                                    {sort === "embalmer_id" && (
                                        <span className={direction === "asc" ? "text-primary" : "text-muted-foreground"}>
                                            {direction === "asc" ? "▲" : "▼"}
                                        </span>
                                    )}
                                </div>
                            </th>
                            <th
                                className="pb-3 pr-4 cursor-pointer select-none group"
                                onClick={() => handleSortChange("embalming_status")}
                            >
                                <div className="flex items-center gap-1">
                                    Status
                                    {sort === "embalming_status" && (
                                        <span className={direction === "asc" ? "text-primary" : "text-muted-foreground"}>
                                            {direction === "asc" ? "▲" : "▼"}
                                        </span>
                                    )}
                                </div>
                            </th>
                            <th
                                className="pb-3 pr-4 cursor-pointer select-none group"
                                onClick={() => handleSortChange("arrived_at")}
                            >
                                <div className="flex items-center gap-1">
                                    Arrived
                                    {sort === "arrived_at" && (
                                        <span className={direction === "asc" ? "text-primary" : "text-muted-foreground"}>
                                            {direction === "asc" ? "▲" : "▼"}
                                        </span>
                                    )}
                                </div>
                            </th>
                            <th
                                className="pb-3 pr-4 cursor-pointer select-none group"
                                onClick={() => handleSortChange("completed_at")}
                            >
                                <div className="flex items-center gap-1">
                                    Completed At
                                    {sort === "completed_at" && (
                                        <span className={direction === "asc" ? "text-primary" : "text-muted-foreground"}>
                                            {direction === "asc" ? "▲" : "▼"}
                                        </span>
                                    )}
                                </div>
                            </th>
                            <th className="pb-3 pr-4 text-right">Action</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y">
                        {profiles.length === 0 ? (
                            <tr>
                                <td colSpan={6} className="py-8 text-center text-muted-foreground">
                                    No deceased profiles found.
                                </td>
                            </tr>
                        ) : (
                            profiles.map((profile) => (
                                <tr
                                    key={profile.id}
                                    className="group border-b hover:bg-muted/50 transition-colors"
                                >
                                    <td className="pb-4 pr-4">
                                        <div className="min-w-0">
                                            <p className="text-sm font-semibold truncate">
                                                {formatPersonName(profile) ||
                                                "Unknown deceased"}
                                            </p>
                                        </div>
                                    </td>
                                    <td className="pb-4 pr-4">
                                        {profile.embalmer ? (
                                            <div className="flex items-center gap-2">
                                                <span className="text-sm">
                                                    {profile.embalmer.f_name} {profile.embalmer.l_name}
                                                </span>
                                                <span
                                                    className="h-1.5 w-1.5 rounded-full bg-green-500"
                                                />
                                            </div>
                                        ) : (
                                            <span className="text-xs text-muted-foreground">
                                                Unassigned
                                            </span>
                                        )}
                                    </td>
                                    <td className="pb-4 pr-4">
                                        <Badge variant={statusVariant(profile.embalming_status)}>
                                            {profile.embalming_status
                                                ? profile.embalming_status.charAt(0).toUpperCase() +
                                                  profile.embalming_status.slice(1)
                                                : "—"}
                                        </Badge>
                                    </td>
                                    <td className="pb-4 pr-4">
                                        <span className="text-xs text-muted-foreground truncate">
                                            {profile.arrived_at
                                                ? formatDate(profile.arrived_at)
                                                : "—"}
                                        </span>
                                    </td>
                                    <td className="pb-4 pr-4">
                                        <span className="text-xs text-muted-foreground truncate">
                                            {profile.completed_at
                                                ? formatDate(profile.completed_at)
                                                : "—"}
                                        </span>
                                    </td>
                                    <td className="pb-4 pr-4 text-right">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() => openAssignModal(profile)}
                                            disabled={
                                                profile.embalming_status ===
                                                "completed"
                                            }
                                        >
                                            Assign
                                        </Button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* ---------- Pagination ---------- */}
            {pagination.total > 0 && (
                <div className="flex items-center justify-between gap-4 pt-4 border-t">
                    <div className="text-xs text-muted-foreground">
                        Showing {pagination.from} to {pagination.to} of {pagination.total} results
                    </div>
                    <div className="flex items-center gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={pagination.current_page <= 1}
                            onClick={() => handlePageChange(pagination.current_page - 1)}
                        >
                            <ChevronLeft className="h-4 w-4" /> Previous
                        </Button>
                        <span className="text-xs text-muted-foreground">
                            Page {pagination.current_page} of {pagination.last_page}
                        </span>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={pagination.current_page >= pagination.last_page}
                            onClick={() => handlePageChange(pagination.current_page + 1)}
                        >
                            Next <ChevronRight className="h-4 w-4" />
                        </Button>
                    </div>
                </div>
            )}

            {/* ---------- Assign modal ---------- */}
            <Dialog
                open={openAssign}
                onOpenChange={(o) => !o && setOpenAssign(false)}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>
                            {selectedProfile
                                ? `Assign Embalmer — ${formatPersonName(selectedProfile)}`
                                : "Assign Embalmer"}
                        </DialogTitle>
                        <DialogDescription>
                            Choose the embalmer to care for this deceased.
                            Re-assignment is blocked once embalming is marked
                            completed.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={(e) => { e.preventDefault(); handleAssign() }}>
                        <Label>Embalmer</Label>
                        <Select
                            value={assignForm.embalmer_id ?? ""}
                            onValueChange={(v) =>
                                setAssignForm((prev) => ({
                                    ...prev,
                                    embalmer_id: v || null,
                                }))
                            }
                            disabled={assigning}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Select an embalmer">
                                    {assignForm.embalmer_id
                                        ? embalmers.find(
                                              (e) => e.id === assignForm.embalmer_id
                                          )?.name ?? null
                                        : null}
                                </SelectValue>
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="">Unassign embalmer</SelectItem>
                                {embalmers.length === 0 ? (
                                    <div className="px-3 py-2 text-xs text-muted-foreground">
                                        No embalmers available
                                    </div>
                                ) : (
                                    embalmers.map((e) => (
                                        <SelectItem key={e.id} value={e.id}>
                                            {e.name}
                                        </SelectItem>
                                    ))
                                )}
                            </SelectContent>
                        </Select>
                        {selectedProfile && selectedProfile.embalming_status === "completed" && (
                            <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-amber-700 dark:text-amber-400">
                                <UserX className="mt-0.5 h-4 w-4 shrink-0" />
                                <span>
                                    Embalming is already completed.
                                    Re-assignment is blocked.
                                </span>
                            </div>
                        )}
                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setOpenAssign(false)}
                                disabled={assigning}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={assigning || selectedProfile?.embalming_status === "completed"}
                            >
                                {assigning ? (
                                    <>
                                        <Plus className="mr-2 h-4 w-4 animate-spin" />
                                        Saving…
                                    </>
                                ) : assignForm.embalmer_id === null
                                  ? "Unassign"
                                  : selectedProfile?.embalmer_id
                                    ? "Re-assign"
                                    : "Assign"}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    )
}

export default Index
