import { useEffect, useState } from "react"
import {
    useLoaderData,
    useRevalidator,
    useSearchParams,
} from "react-router-dom"
import { toast } from "sonner"
import {
    Link2,
    MapPin,
    Plus,
    RefreshCw,
    Search,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import BodyRetrievalTable from "@/components/body_retrieval/BodyRetrievalTable"
import CreateBodyRetrievalModal from "@/components/body_retrieval/CreateBodyRetrievalModal"
import ViewBodyRetrievalModal from "@/components/body_retrieval/ViewBodyRetrievalModal"
import {
    fetchBodyRetrievals,
    fetchDrivers,
    fetchEmbalmers,
} from "@/services/bodyRetrieval.service"
import type {
    BodyRetrievalPagination,
    BodyRetrievalRecord,
} from "@/types/bodyRetrieval.type"
import { cn } from "@/lib/utils"

/* ============================================================
 * LOADER
 * ============================================================ */

export const bodyRetrievalLoader = async () => {
    try {
        const [records, drivers, embalmers] = await Promise.all([
            fetchBodyRetrievals(""),
            fetchDrivers(),
            fetchEmbalmers(),
        ])
        return {
            records,
            drivers,
            embalmers,
        }
    } catch (error) {
        console.error("Failed to load body retrievals:", error)
        throw new Error("Failed to load body retrievals")
    }
}

/* ============================================================
 * PAGE
 * ============================================================ */

const StatChip = ({
    icon: Icon,
    label,
    value,
}: {
    icon: React.ElementType
    label: string
    value: number
}) => (
    <div className="flex items-center gap-2 rounded-lg border bg-card px-3 py-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary/10 text-primary">
            <Icon className="h-4 w-4" />
        </div>
        <div className="leading-tight">
            <p className="text-sm font-semibold tabular-nums">{value}</p>
            <p className="text-[11px] text-muted-foreground">{label}</p>
        </div>
    </div>
)

const Index = () => {
    const loaded = useLoaderData() as {
        records: BodyRetrievalPagination
        drivers: { id: string; name: string; contact_number: string | null }[]
        embalmers: { id: string; name: string; contact_number: string | null }[]
    }
    const { revalidate, state } = useRevalidator()
    const [searchParams, setSearchParams] = useSearchParams()

    const [records, setRecords] = useState<BodyRetrievalPagination>(loaded.records)

    const searchTerm = searchParams.get("search") ?? ""
    const [inputValue, setInputValue] = useState(searchTerm)

    useEffect(() => {
        setInputValue(searchTerm)
    }, [searchTerm])

    useEffect(() => {
        setRecords(loaded.records)
    }, [loaded.records])

    const [openCreate, setOpenCreate] = useState(false)
    const [createMode, setCreateMode] = useState<"new" | "existing">("new")
    const [openView, setOpenView] = useState(false)
    const [editingRecord, setEditingRecord] = useState<BodyRetrievalRecord | null>(
        null,
    )
    const [currentRecord, setCurrentRecord] =
        useState<BodyRetrievalRecord | null>(null)

    const isLoading = state === "loading"

    const stats = records.stats
    const pendingProfiles = stats?.pending_profiles ?? 0

    const openCreateModal = (mode: "new" | "existing") => {
        setCreateMode(mode)
        setEditingRecord(null)
        setOpenCreate(true)
    }

    /* ---------- Search ---------- */
    const commitSearch = (value: string) => {
        const next = new URLSearchParams(searchParams)
        next.delete("page")
        const trimmed = value.trim()
        if (trimmed) next.set("search", trimmed)
        else next.delete("search")
        setSearchParams(next, { replace: true })
    }

    const handleSearchSubmit = () => {
        if (inputValue.trim() === searchTerm) return
        commitSearch(inputValue)
    }

    const handleClearSearch = () => {
        setInputValue("")
        if (searchTerm) commitSearch("")
    }

    const handleRefresh = async () => {
        await revalidate()
        toast.success("Body retrievals refreshed")
    }

    const handleViewUpdated = (updated: BodyRetrievalRecord) => {
        setCurrentRecord(updated)
        setRecords((prev) => ({
            ...prev,
            data: prev.data.map((r) => (r.id === updated.id ? updated : r)),
        }))
        revalidate()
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
                                <MapPin className="h-7 w-7 text-primary sm:h-8 sm:w-8" />
                                Body Retrieval
                            </h1>
                        </div>
                        <p className="max-w-xl text-sm text-muted-foreground">
                            Record the arrival of a deceased person and their
                            profile. This is separate from creating a funeral
                            case.
                        </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                        <Button
                            variant="outline"
                            size="icon"
                            onClick={handleRefresh}
                            disabled={isLoading}
                            aria-label="Refresh body retrievals"
                        >
                            <RefreshCw
                                className={cn("h-4 w-4", isLoading && "animate-spin")}
                            />
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openCreateModal("existing")}
                        >
                            <Link2 className="mr-2 h-4 w-4" />
                            Link Existing Profile
                            {pendingProfiles > 0 && (
                                <Badge
                                    variant="secondary"
                                    className="ml-2 rounded-full px-1.5 text-[11px] tabular-nums"
                                >
                                    {pendingProfiles}
                                </Badge>
                            )}
                        </Button>
                        <Button
                            size="sm"
                            onClick={() => openCreateModal("new")}
                        >
                            <Plus className="mr-2 h-4 w-4" />
                            Record Retrieval
                        </Button>
                    </div>
                </div>
            </div>

            {/* ---------- Stats + search ---------- */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                    <StatChip
                        icon={MapPin}
                        label="Total records"
                        value={stats?.total ?? records.total}
                    />
                    <StatChip
                        icon={Link2}
                        label="Awaiting retrieval"
                        value={pendingProfiles}
                    />
                </div>

                <div className="flex w-full items-center gap-2 sm:w-auto">
                    <div className="relative flex-1 sm:w-72">
                        <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            placeholder="Search by name or hospital…"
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
            </div>

            {/* ---------- Table ---------- */}
            <div className="min-h-0 flex-1">
                <BodyRetrievalTable
                    records={records}
                    setRecords={setRecords}
                    searchTerm={searchTerm}
                    onOpen={(record) => {
                        setCurrentRecord(record)
                        setOpenView(true)
                    }}
                    onCreate={() => openCreateModal("new")}
                    onClearFilters={handleClearSearch}
                />
            </div>

            {/* ---------- Modals ---------- */}
            <CreateBodyRetrievalModal
                open={openCreate || editingRecord !== null}
                record={editingRecord}
                initialMode={createMode}
                onClose={() => {
                    setOpenCreate(false)
                    setEditingRecord(null)
                }}
                drivers={loaded.drivers}
                embalmers={loaded.embalmers}
                onSuccess={(record) => {
                    setOpenCreate(false)
                    setEditingRecord(null)
                    handleViewUpdated(record)
                }}
            />

            <ViewBodyRetrievalModal
                open={openView}
                record={currentRecord}
                onClose={() => {
                    setOpenView(false)
                    setCurrentRecord(null)
                }}
                onUpdated={handleViewUpdated}
                onEdit={(record) => {
                    setOpenView(false)
                    setEditingRecord(record)
                }}
            />
        </div>
    )
}

export default Index
