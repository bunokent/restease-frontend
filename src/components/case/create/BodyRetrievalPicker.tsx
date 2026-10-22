import * as React from "react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Search, Loader2, FileWarning, Ambulance } from "lucide-react"
import { toast } from "sonner"

import { fetchAvailableBodyRetrievals } from "@/services/bodyRetrieval.service"
import type { BodyRetrievalRecord } from "@/types/bodyRetrieval.type"

/* ============================================================
 * HELPERS
 * ============================================================ */

const formatDateTime = (value: string | null): string => {
    if (!value) return "—"
    const d = new Date(value)
    if (isNaN(d.getTime())) return "—"
    return d.toLocaleString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
    })
}

const deceasedName = (record: BodyRetrievalRecord): string => {
    const p = record.deceased_profile
    if (!p) return "Unknown deceased"
    return [p.f_name, p.m_name, p.l_name].filter(Boolean).join(" ").trim() || "Unknown deceased"
}

/* ============================================================
 * PROPS
 * ============================================================ */

interface Props {
    /** Id of the selected body retrieval record. */
    value: string | null
    /** Fired with the picked record so the caller can pre-fill the profile. */
    onSelect: (record: BodyRetrievalRecord | null) => void
    error?: string
}

/* ============================================================
 * MAIN
 * ============================================================ */

const BodyRetrievalPicker = ({ value, onSelect, error }: Props) => {
    const [search, setSearch] = React.useState("")
    const [records, setRecords] = React.useState<BodyRetrievalRecord[]>([])
    const [loading, setLoading] = React.useState(false)
    /* Kept locally so the summary survives a search that filters the pick out. */
    const [selectedRecord, setSelectedRecord] = React.useState<BodyRetrievalRecord | null>(
        null,
    )

    /* ---------- Fetch the records still free to be used ---------- */
    React.useEffect(() => {
        let cancelled = false
        const timer = setTimeout(() => {
            setLoading(true)
            fetchAvailableBodyRetrievals(search)
                .then((data) => {
                    if (cancelled) return
                    setRecords(data)
                })
                .catch(() => {
                    if (cancelled) return
                    toast.error("Failed to load body retrieval records")
                })
                .finally(() => {
                    if (!cancelled) setLoading(false)
                })
        }, 250)

        return () => {
            cancelled = true
            clearTimeout(timer)
        }
    }, [search])

    const selected = selectedRecord ?? records.find((r) => r.id === value) ?? null

    const handleSelect = (record: BodyRetrievalRecord | null) => {
        setSelectedRecord(record)
        onSelect(record)
    }

    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                    <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/10">
                        <Ambulance className="h-3.5 w-3.5 text-primary" />
                    </div>
                    <h3 className="text-sm font-semibold">
                        Body Retrieval Record
                        <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                            (Optional)
                        </span>
                    </h3>
                </div>

                {value && (
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-7 text-xs"
                        onClick={() => handleSelect(null)}
                    >
                        Clear
                    </Button>
                )}
            </div>

            <p className="text-[11px] text-muted-foreground">
                Pick the retrieval record this case is filed from. Without
                one, the details of the deceased are entered by hand.
            </p>

            <div className="relative">
                <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                    placeholder="Search by deceased name or hospital…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="h-9 pl-8"
                />
            </div>

            <div className="max-h-64 overflow-y-auto rounded-md border">
                {loading ? (
                    <div className="flex items-center justify-center py-6 text-xs text-muted-foreground">
                        <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                        Loading retrievals…
                    </div>
                ) : records.length === 0 ? (
                    <div className="px-3 py-6 text-center text-xs text-muted-foreground">
                        {search
                            ? "No retrievals match your search."
                            : "No retrievals left to file a case from."}
                    </div>
                ) : (
                    records.map((r) => {
                        const isActive = r.id === value
                        const hasCertificate = r.death_certificate_received
                        return (
                            <button
                                type="button"
                                key={r.id}
                                onClick={() =>
                                    handleSelect(isActive ? null : r)
                                }
                                className={
                                    "flex w-full items-center justify-between gap-2 border-b px-3 py-2 text-left text-sm transition-colors last:border-b-0 hover:bg-accent " +
                                    (isActive ? "bg-primary/5" : "")
                                }
                            >
                                <div className="min-w-0 flex-1">
                                    <p className="truncate font-medium">
                                        {deceasedName(r)}
                                    </p>
                                    <p className="truncate text-xs text-muted-foreground">
                                        {r.hospital_or_morgue ?? "Unknown location"} •{" "}
                                        {formatDateTime(r.arrived_at)}
                                    </p>
                                </div>
                                {!hasCertificate && (
                                    <Badge
                                        variant="outline"
                                        className="shrink-0 gap-1 border-amber-300 text-[10px] text-amber-700 dark:border-amber-900 dark:text-amber-400"
                                    >
                                        <FileWarning className="h-3 w-3" />
                                        No certificate
                                    </Badge>
                                )}
                            </button>
                        )
                    })
                )}
            </div>

            {selected && (
                <div className="rounded-md border bg-muted/20 px-3 py-2 text-[11px] text-muted-foreground">
                    <span className="font-medium text-foreground">
                        {deceasedName(selected)}
                    </span>{" "}
                    • retrieved from {selected.hospital_or_morgue ?? "an unknown location"}
                    {selected.arrived_at
                        ? ` • arrived ${formatDateTime(selected.arrived_at)}`
                        : ""}
                </div>
            )}

            {error && <p className="text-xs text-destructive">{error}</p>}
        </div>
    )
}

export default BodyRetrievalPicker
