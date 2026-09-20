import * as React from "react"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Search, User, UserPlus, Check, Loader2 } from "lucide-react"
import type { Client } from "@/types/plan.type"

interface Props {
    /** When provided, the picker is locked to this client (from route param) */
    lockedClientId: number | null
    clients: Client[]
    selectedClientId: number | null
    onSelect: (id: number) => void
    loading?: boolean
    error?: string
}

const ClientPicker = ({
    lockedClientId,
    clients,
    selectedClientId,
    onSelect,
    loading,
    error,
}: Props) => {
    const [search, setSearch] = React.useState("")

    const filtered = React.useMemo(() => {
        const term = search.toLowerCase().trim()
        if (!term) return clients
        return clients.filter((c) => {
            const full = `${c.f_name ?? ""} ${c.l_name ?? ""}`.toLowerCase()
            return (
                full.includes(term) ||
                c.contact_number?.toLowerCase().includes(term) ||
                c.email?.toLowerCase().includes(term)
            )
        })
    }, [clients, search])

    /* ---------- Locked mode ---------- */
    if (lockedClientId) {
        const activeClient = clients.find((c) => c.id === lockedClientId)
        if (!activeClient) return null

        return (
            <div className="rounded-lg border bg-background p-3">
                <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary">
                        <User className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">
                            {activeClient.f_name} {activeClient.l_name}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                            {activeClient.contact_number || activeClient.email || "No contact"}
                        </p>
                    </div>
                </div>
            </div>
        )
    }

    /* ---------- Picker mode ---------- */
    return (
        <div className="space-y-3">
            <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/10">
                    <UserPlus className="h-3.5 w-3.5 text-primary" />
                </div>
                <h3 className="text-sm font-semibold">
                    Select Client <span className="text-red-500">*</span>
                </h3>
            </div>

            <div className="relative">
                <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                    placeholder="Search by name, phone, or email…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="h-9 pl-8"
                />
            </div>

            <div className="max-h-64 overflow-y-auto rounded-md border">
                {loading ? (
                    <div className="flex items-center justify-center py-6 text-xs text-muted-foreground">
                        <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                        Loading clients…
                    </div>
                ) : filtered.length === 0 ? (
                    <div className="px-3 py-6 text-center text-xs text-muted-foreground">
                        No clients match your search.
                    </div>
                ) : (
                    filtered.map((c) => {
                        const isActive = c.id === selectedClientId
                        const activePkgs =
                            c.packages?.filter((p) => p.status === "active").length ?? 0
                        return (
                            <button
                                type="button"
                                key={c.id}
                                onClick={() => {
                                    onSelect(c.id)
                                    setSearch("")
                                }}
                                className={
                                    "flex w-full items-center justify-between gap-2 border-b px-3 py-2 text-left text-sm transition-colors last:border-b-0 hover:bg-accent " +
                                    (isActive ? "bg-primary/5" : "")
                                }
                            >
                                <div className="min-w-0 flex-1">
                                    <p className="truncate font-medium">
                                        {c.f_name} {c.l_name}
                                    </p>
                                    <p className="truncate text-xs text-muted-foreground">
                                        {c.contact_number || c.email || "No contact"}
                                    </p>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Badge
                                        variant={activePkgs > 0 ? "default" : "outline"}
                                        className="text-[10px]"
                                    >
                                        {activePkgs} pkg
                                    </Badge>
                                    {isActive && <Check className="h-4 w-4 text-primary" />}
                                </div>
                            </button>
                        )
                    })
                )}
            </div>

            {error && <p className="text-xs text-destructive">{error}</p>}
        </div>
    )
}

export default ClientPicker