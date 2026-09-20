import { Button } from "@/components/ui/button"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { Package, X, AlertCircle } from "lucide-react"
import type { ClientPackage } from "@/types/plan.type"
import NewPackageForm, { type NewPackageValue } from "./NewPackageForm"

interface Props {
    hasClient: boolean
    packages: ClientPackage[]
    selectedPackageId: number | null
    onSelectPackage: (id: number | null) => void

    /* Inline new-package panel */
    showNewPackage: boolean
    onToggleNewPackage: (next: boolean) => void
    newPackage: NewPackageValue
    onNewPackageChange: (next: NewPackageValue) => void

    errors?: Record<string, string>
}

const ClientPackagePicker = ({
    hasClient,
    packages,
    selectedPackageId,
    onSelectPackage,
    showNewPackage,
    onToggleNewPackage,
    newPackage,
    onNewPackageChange,
    errors,
}: Props) => {
    /* Compute label for the trigger — plain string, so Base UI's placeholder
       fallback works when nothing is selected. */
    const selectedPackage = packages.find((p) => p.id === selectedPackageId)
    const selectedLabel = selectedPackage
        ? `${selectedPackage.service_package?.name ?? "Package"} — Qty ${selectedPackage.quantity}`
        : null

    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/10">
                        <Package className="h-3.5 w-3.5 text-primary" />
                    </div>
                    <h3 className="text-sm font-semibold">
                        Client Package <span className="text-red-500">*</span>
                    </h3>
                </div>

                {hasClient && !showNewPackage && packages.length > 0 && (
                    <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="h-7 text-xs"
                        onClick={() => onToggleNewPackage(true)}
                    >
                        + New Package
                    </Button>
                )}
            </div>

            {!hasClient ? (
                <p className="rounded-md border border-dashed px-3 py-4 text-center text-xs text-muted-foreground">
                    Select a client to view their packages
                </p>
            ) : showNewPackage ? (
                <div className="rounded-lg border p-4">
                    <div className="mb-3 flex items-center justify-between">
                        <p className="text-xs font-semibold text-foreground">
                            New Package (one-time payment)
                        </p>
                        <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="h-6 w-6"
                            onClick={() => onToggleNewPackage(false)}
                            aria-label="Cancel adding package"
                        >
                            <X className="h-3.5 w-3.5" />
                        </Button>
                    </div>
                    <NewPackageForm
                        value={newPackage}
                        onChange={onNewPackageChange}
                        errors={errors}
                    />
                </div>
            ) : packages.length === 0 ? (
                <div className="rounded-md border border-dashed p-3 text-center">
                    <AlertCircle className="mx-auto mb-1.5 h-4 w-4 text-amber-500" />
                    <p className="text-xs text-muted-foreground">
                        No active packages for this client.
                    </p>
                    <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="mt-2 h-7 text-xs"
                        onClick={() => onToggleNewPackage(true)}
                    >
                        Add a package
                    </Button>
                </div>
            ) : (
                <Select
                    value={selectedPackageId}
                    onValueChange={(v) => onSelectPackage(v)}
                >
                    <SelectTrigger className="h-10 w-full">
                        <SelectValue placeholder="Select a client package">
                            {selectedLabel}
                        </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                        {packages.map((p) => (
                            <SelectItem key={p.id} value={p.id}>
                                {p.service_package?.name ?? "Package"} — Qty{" "}
                                {p.quantity}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            )}

            {errors?.client_package_id && !showNewPackage && (
                <p className="text-xs text-destructive">{errors.client_package_id}</p>
            )}
        </div>
    )
}

export default ClientPackagePicker