import { ExternalLink, Package } from "lucide-react";
import { Link } from "react-router-dom";

import { buttonVariants } from "@/components/ui/button";
import { shortDate } from "@/components/requisition/Job/admin/constants";
import { cn } from "@/lib/utils";
import type { JobRequest } from "@/types/requisition.type";

interface Props {
    request: JobRequest;
}

function Detail({
    label,
    value,
    className,
}: {
    label: string;
    value: React.ReactNode;
    className?: string;
}) {
    return (
        <div className={cn("min-w-0", className)}>
            <dt className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                {label}
            </dt>
            <dd className="mt-1 text-sm font-medium break-words">{value}</dd>
        </div>
    );
}

function SubHeading({ children }: { children: React.ReactNode }) {
    return (
        <h3 className="mt-5 mb-3 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            {children}
        </h3>
    );
}

/**
 * Case Information block for a cremation record: the linked case, the client
 * that filed it, the deceased, and the relevant case details.
 */
export default function CremationCaseInformation({ request }: Props) {
    const funeralCase = request.funeral_case;
    const deceased = funeralCase?.deceased_profile;
    const client = deceased?.client;
    const packageName =
        funeralCase?.client_package?.service_package?.name ??
        funeralCase?.client_package?.package_no;

    return (
        <section className="mb-6 rounded-xl border bg-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold tracking-tight">
                    Case Information
                </h2>

                {funeralCase && (
                    <Link
                        to={`/admin/cases/${funeralCase.id}`}
                        className={cn(
                            buttonVariants({ variant: "outline", size: "sm" })
                        )}
                    >
                        Open case
                        <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                )}
            </div>

            {!funeralCase ? (
                <p className="mt-4 text-sm text-muted-foreground">
                    No funeral case is linked to this request.
                </p>
            ) : (
                <>
                    <dl className="mt-4 grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
                        <Detail
                            label="Case number"
                            value={
                                <span className="font-mono">
                                    {funeralCase.case_number}
                                </span>
                            }
                        />
                        <Detail
                            label="Case status"
                            value={funeralCase.status}
                        />
                        <Detail
                            label="Interment type"
                            value={funeralCase.interment_type ?? "—"}
                        />
                        <Detail
                            label="Wake start"
                            value={shortDate(funeralCase.wake_start_date)}
                        />
                        <Detail
                            label="Interment date"
                            value={shortDate(funeralCase.interment_date)}
                        />
                        <Detail
                            label="Interment time"
                            value={funeralCase.interment_time || "—"}
                        />
                        <Detail
                            label="Interment place"
                            value={funeralCase.interment_place || "—"}
                        />
                        <Detail
                            label="Chapel"
                            value={funeralCase.chapel?.name || "—"}
                        />
                        <Detail
                            className="sm:col-span-2 lg:col-span-3"
                            label="Service package availed"
                            value={
                                <span className="inline-flex items-center gap-1.5">
                                    <Package className="h-3.5 w-3.5 text-muted-foreground" />
                                    {packageName || "—"}
                                </span>
                            }
                        />
                    </dl>

                    <SubHeading>Client information</SubHeading>
                    <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
                        <Detail
                            label="Client"
                            value={
                                client?.full_name ||
                                [client?.f_name, client?.l_name]
                                    .filter(Boolean)
                                    .join(" ") ||
                                "—"
                            }
                        />
                        <Detail
                            label="Contact number"
                            value={client?.contact_number || "—"}
                        />
                        <Detail
                            label="Email"
                            value={client?.email || "—"}
                        />
                        <Detail
                            className="sm:col-span-2 lg:col-span-3"
                            label="Address"
                            value={client?.address || "—"}
                        />
                    </dl>

                    <SubHeading>Deceased information</SubHeading>
                    <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
                        <Detail
                            label="Deceased"
                            value={
                                [deceased?.f_name, deceased?.l_name]
                                    .filter(Boolean)
                                    .join(" ") || "—"
                            }
                        />
                        <Detail
                            label="Sex"
                            value={deceased?.sex ?? "—"}
                        />
                        <Detail
                            label="Date of birth"
                            value={deceased?.dob ? shortDate(deceased.dob) : "—"}
                        />
                        <Detail
                            label="Civil status"
                            value={deceased?.civil_status ?? "—"}
                        />
                        <Detail
                            label="Religion"
                            value={deceased?.religion || "—"}
                        />
                        <Detail
                            label="Place of death"
                            value={deceased?.place_of_death || "—"}
                        />
                    </dl>

                </>
            )}
        </section>
    );
}
