import { useEffect, useState } from "react";
import { Loader2, Package, Search, X } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

import { fetchCases } from "@/services/case.service";
import { fetchServicePackages } from "@/services/plan.service";
import type { FuneralCase } from "@/types/case.type";
import type { ServicePackage } from "@/types/plan.type";

import { cn } from "@/lib/utils";
import { shortDate } from "@/components/requisition/Job/admin/constants";

interface Props {
    /** The currently selected case, or null. */
    value: FuneralCase | null;
    onChange: (funeralCase: FuneralCase | null) => void;
    disabled?: boolean;
    error?: string;
}

/** The client package a case availed, when the payload carries one. */
function packageLabel(funeralCase: FuneralCase): string {
    return (
        funeralCase.client_package?.service_package?.name ??
        funeralCase.client_package?.package_no ??
        "No package on file"
    );
}

function deceasedLabel(funeralCase: FuneralCase): string {
    const name = [
        funeralCase.deceased_profile?.f_name,
        funeralCase.deceased_profile?.l_name,
    ]
        .filter(Boolean)
        .join(" ");

    return name || "Unknown deceased";
}

/**
 * Case selector shown when the "Cremation" job type is picked. Cases can be
 * searched by case number / deceased name and filtered by the client package
 * availed for the case.
 */
export default function CremationCasePicker({
    value,
    onChange,
    disabled,
    error,
}: Props) {
    const [search, setSearch] = useState("");
    const [packageId, setPackageId] = useState("all");
    const [cases, setCases] = useState<FuneralCase[]>([]);
    const [packages, setPackages] = useState<ServicePackage[]>([]);
    const [loading, setLoading] = useState(false);

    // Load the package options used to filter the case list.
    useEffect(() => {
        let cancelled = false;

        (async () => {
            try {
                const data = await fetchServicePackages();
                if (!cancelled) setPackages(Array.isArray(data) ? data : []);
            } catch {
                if (!cancelled) setPackages([]);
            }
        })();

        return () => {
            cancelled = true;
        };
    }, []);

    // Debounced, server-side search + package filter.
    useEffect(() => {
        let cancelled = false;

        const timer = setTimeout(async () => {
            if (cancelled) return;
            setLoading(true);

            try {
                const params = new URLSearchParams();
                if (search.trim()) params.set("search", search.trim());
                if (packageId !== "all") {
                    params.set("service_package_id", packageId);
                }
                // Only ongoing cases that do not already have a job request
                // can take on a new cremation request.
                params.set("status", "ongoing");
                params.set("without_job_request", "1");
                const query = params.toString();

                const response = await fetchCases(query ? `?${query}` : "");
                if (cancelled) return;

                const data = (response?.data ?? []) as FuneralCase[];
                setCases(Array.isArray(data) ? data : []);
            } catch {
                if (!cancelled) setCases([]);
            } finally {
                if (!cancelled) setLoading(false);
            }
        }, 300);

        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [search, packageId]);

    return (
        <div className="space-y-2">
            <Label>
                Case
                <span className="text-destructive"> *</span>
            </Label>

            {value ? (
                <div className="rounded-lg border bg-muted/30 p-3">
                    <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 space-y-0.5">
                            <p className="font-mono text-sm font-medium">
                                {value.case_number}
                            </p>
                            <p className="text-sm">
                                {deceasedLabel(value)}
                                {value.deceased_profile?.client?.full_name
                                    ? ` · Client: ${value.deceased_profile.client.full_name}`
                                    : ""}
                            </p>
                            <p className="flex items-center gap-1 text-xs text-muted-foreground">
                                <Package className="h-3 w-3" />
                                {packageLabel(value)}
                            </p>
                            <p className="text-xs text-muted-foreground">
                                Status: {value.status} · Interment:{" "}
                                {value.interment_type ?? "not set"} · Wake:{" "}
                                {shortDate(value.wake_start_date)} · Interment:{" "}
                                {shortDate(value.interment_date)}
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={() => onChange(null)}
                            disabled={disabled}
                            className="shrink-0 rounded-md p-1 text-muted-foreground hover:bg-accent"
                            aria-label="Clear selected case"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </div>

                    {value.interment_type !== "cremation" && (
                        <p className="mt-2 text-xs font-medium text-amber-600 dark:text-amber-500">
                            Submitting this request marks the case as a
                            cremation.
                        </p>
                    )}
                </div>
            ) : (
                <>
                    <div className="grid gap-2 sm:grid-cols-2">
                        <div className="relative">
                            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                placeholder="Search case no. or deceased..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                disabled={disabled}
                                className="pl-9"
                                aria-invalid={!!error}
                            />
                        </div>

                        <Select
                            value={packageId}
                            onValueChange={(next) =>
                                setPackageId(next ?? "all")
                            }
                            disabled={disabled}
                        >
                            <SelectTrigger className="w-full">
                                <SelectValue>
                                    {packageId === "all"
                                        ? "All client packages"
                                        : (packages.find(
                                              (pkg) =>
                                                  String(pkg.id) === packageId
                                          )?.name ?? "Client package")}
                                </SelectValue>
                            </SelectTrigger>
                            <SelectContent className="max-h-60 overflow-y-auto">
                                <SelectItem value="all">
                                    All client packages
                                </SelectItem>
                                {packages.map((pkg) => (
                                    <SelectItem
                                        key={pkg.id}
                                        value={String(pkg.id)}
                                    >
                                        {pkg.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="max-h-56 space-y-1 overflow-y-auto rounded-lg border p-1">
                        {loading ? (
                            <p className="flex items-center gap-2 px-3 py-2 text-sm text-muted-foreground">
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                Searching cases...
                            </p>
                        ) : cases.length === 0 ? (
                            <p className="px-3 py-2 text-sm text-muted-foreground">
                                No cases match your search.
                            </p>
                        ) : (
                            cases.map((funeralCase) => (
                                <button
                                    key={funeralCase.id}
                                    type="button"
                                    onClick={() => onChange(funeralCase)}
                                    disabled={disabled}
                                    className={cn(
                                        "flex w-full flex-col items-start rounded-md px-3 py-2 text-left text-sm",
                                        "hover:bg-accent hover:text-accent-foreground"
                                    )}
                                >
                                    <span className="font-mono text-xs font-medium">
                                        {funeralCase.case_number}
                                    </span>
                                    <span>
                                        {deceasedLabel(funeralCase)}
                                        {funeralCase.deceased_profile?.client
                                            ?.full_name
                                            ? ` · ${funeralCase.deceased_profile.client.full_name}`
                                            : ""}
                                    </span>
                                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                                        <Package className="h-3 w-3" />
                                        {packageLabel(funeralCase)}
                                    </span>
                                </button>
                            ))
                        )}
                    </div>
                </>
            )}

            {error && (
                <p className="text-sm font-medium text-destructive" role="alert">
                    {error}
                </p>
            )}
        </div>
    );
}
