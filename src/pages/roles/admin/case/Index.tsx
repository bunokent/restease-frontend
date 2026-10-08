import { useState } from "react"
import { useLoaderData, useRevalidator, useSearchParams } from "react-router-dom"
import { LoaderPinwheel } from "lucide-react"
import { toast } from "sonner"
import Header from "@/components/case/Header"
import FuneralCaseTableList from "@/components/case/CaseTableList"
import ViewFuneralCaseModal from "@/components/case/ViewCaseModal"
import EditFuneralCaseModal from "@/components/case/EditCaseModal"
import CreateCaseModal from "@/components/case/create/CreateCaseModal"
import type { FuneralCase } from "@/types/case.type"
import type { Client } from "@/types/plan.type"
import { fetchCases } from "@/services/case.service"
import { fetchClients } from "@/services/plan.service"

/* ============================================================
 * LOADER
 * ============================================================ */

export const funeralCasesLoader = async () => {
    try {
        const [casesRes, clientsRes] = await Promise.all([
            fetchCases(),
            fetchClients(""),
        ])
        return {
            cases: casesRes.data ?? [],
            clients: clientsRes?.data ?? [],  
        }
    } catch (error) {
        console.error("Failed to load funeral cases:", error)
        throw new Error("Failed to load funeral cases")
    }
}

/* ============================================================
 * PAGE
 * ============================================================ */

const Index = () => {
    const { cases, clients } = useLoaderData() as {
        cases: FuneralCase[]
        clients: Client[]
    }
    const { revalidate, state } = useRevalidator()

    const [searchTerm, setSearchTerm] = useState("")
    const [statusFilter, setStatusFilter] = useState<string>("all")
    const [openView, setOpenView] = useState(false)
    const [openEdit, setOpenEdit] = useState(false)
    const [currentCase, setCurrentCase] = useState<FuneralCase | null>(null)
    const [searchParams, setSearchParams] = useSearchParams()
    const prefillClientId = searchParams.get("client")

    const [openCreate, setOpenCreate] = useState(Boolean(prefillClientId))

    const handleCloseCreate = () => {
        setOpenCreate(false)
        if (prefillClientId) {
            const next = new URLSearchParams(searchParams)
            next.delete("client")
            setSearchParams(next, { replace: true })
        }
    }

    const isLoading = state === "loading"

    const filteredCases = cases.filter((funeralCase) => {
        const term = searchTerm.toLowerCase().trim()
        const profile = funeralCase.deceased_profile

        const matchesSearch =
            !term ||
            funeralCase.case_number?.toLowerCase().includes(term) ||
            profile?.f_name?.toLowerCase().includes(term) ||
            profile?.l_name?.toLowerCase().includes(term) ||
            `${profile?.f_name ?? ""} ${profile?.l_name ?? ""}`
                .toLowerCase()
                .includes(term) ||
            funeralCase.interment_place?.toLowerCase().includes(term)

        const matchesStatus =
            statusFilter === "all" ||
            funeralCase.status?.toLowerCase() === statusFilter.toLowerCase()

        return matchesSearch && matchesStatus
    })

    const handleRefresh = async () => {
        await revalidate()
        toast.success("Funeral cases refreshed")
    }

    const handleClearFilters = () => {
        setSearchTerm("")
        setStatusFilter("all")
    }

    const handleApproved = (updated: FuneralCase) => {
        // Update the currently-viewed case in place so the modal shows
        // the new status without a full reload…
        setCurrentCase(updated)
        // …then refetch the list so the table reflects the change too.
        revalidate()
    }

    if (isLoading && cases.length === 0) {
        return (
            <div className="flex h-full w-full items-center justify-center">
                <LoaderPinwheel className="animate-spin" />
            </div>
        )
    }

    console.log(cases)

    return (
        <div className="p-5 h-full">
            <Header
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                statusFilter={statusFilter}
                onStatusFilterChange={(value) => setStatusFilter(value ?? "all")}
                onRefresh={handleRefresh}
                onCreate={() => setOpenCreate(true)}
                isLoading={isLoading}
            />

            <FuneralCaseTableList
                cases={filteredCases}
                setOpenView={setOpenView}
                setCurrentCase={setCurrentCase}
                onRefresh={revalidate}
                searchTerm={searchTerm}
                statusFilter={statusFilter}
                onClearFilters={handleClearFilters}
            />

            <CreateCaseModal
                open={openCreate}
                clientId={prefillClientId ? String(prefillClientId) : null}
                clients={clients}
                onClose={handleCloseCreate}
                onSuccess={() => {
                    handleCloseCreate()
                    revalidate()
                }}
            />

            <ViewFuneralCaseModal
                open={openView}
                funeralCase={currentCase}
                onClose={() => {
                    setOpenView(false)
                    setCurrentCase(null)
                }}
                onEdit={() => {
                    setOpenView(false)
                    setOpenEdit(true)
                }}
                onApproved={handleApproved}
            />

            <EditFuneralCaseModal
                open={openEdit}
                funeralCase={currentCase}
                onClose={() => {
                    setOpenEdit(false)
                    setCurrentCase(null)
                }}
                onSuccess={() => {
                    setOpenEdit(false)
                    setCurrentCase(null)
                    revalidate()
                }}
            />
        </div>
    )
}

export default Index