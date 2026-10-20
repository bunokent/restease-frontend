import { useEffect, useState } from "react"
import { useLoaderData, useRevalidator, useSearchParams } from "react-router-dom"
import { LoaderPinwheel } from "lucide-react"
import { toast } from "sonner"
import Header from "@/components/case/Header"
import FuneralCaseTableList from "@/components/case/CaseTableList"
import ViewFuneralCaseModal from "@/components/case/ViewCaseModal"
import EditDeceasedProfileDialog from "@/components/case/EditDeceasedProfileDialog"
import CreateCaseModal from "@/components/case/create/CreateCaseModal"
import type { FuneralCase, FuneralCasePagination } from "@/types/case.type"
import type { Client } from "@/types/plan.type"
import { fetchCases } from "@/services/case.service"
import { fetchClients } from "@/services/plan.service"
import { useCanEditCase } from "@/lib/wakeRoutes"

/* ============================================================
 * LOADER
 * ============================================================ */

export const funeralCasesLoader = async () => {
  try {
    const [casesRes, clientsRes] = await Promise.all([
      fetchCases(""),
      fetchClients(""),
    ])
    return {
      // casesRes is already the paginator (fetchCases unwraps to response.data.data)
      cases: casesRes,
      // clientsRes is also the paginator; we only need the array for the modal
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
  const loaded = useLoaderData() as {
    cases: FuneralCasePagination
    clients: Client[]
  }
  const { revalidate, state } = useRevalidator()
  const [searchParams, setSearchParams] = useSearchParams()

  // Paginator lives in state; table fetches update it
  const [cases, setCases] = useState<FuneralCasePagination>(loaded.cases)
  const clients = loaded.clients

  // Committed filters (from URL)
  const searchTerm = searchParams.get("search") ?? ""
  const statusFilter = searchParams.get("status") ?? "all"

  // Draft input (doesn't touch URL until Enter/click)
  const [inputValue, setInputValue] = useState(searchTerm)
  useEffect(() => { setInputValue(searchTerm) }, [searchTerm])

  // Keep state in sync when the loader re-runs (e.g. after revalidate())
  useEffect(() => { setCases(loaded.cases) }, [loaded.cases])

  const [openView, setOpenView] = useState(false)
  const [openEdit, setOpenEdit] = useState(false)
  const [currentCase, setCurrentCase] = useState<FuneralCase | null>(null)

  const prefillClientId = searchParams.get("client")
  const [openCreate, setOpenCreate] = useState(Boolean(prefillClientId))

  const isLoading = state === "loading"

  // The case-update endpoint is admin-only; the frontdesk shares this page
  // view-only (matches the wake schedule edit gating).
  const canEdit = useCanEditCase()

  /* ---------- Filter helpers ---------- */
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

  const handleSearchClear = () => {
    setInputValue("")
    if (searchTerm) commitSearch("")
  }

  const setStatus = (value: string) => {
    const next = new URLSearchParams(searchParams)
    next.delete("page")
    if (value && value !== "all") next.set("status", value)
    else next.delete("status")
    setSearchParams(next, { replace: true })
  }

  const handleClearFilters = () => {
    const next = new URLSearchParams(searchParams)
    next.delete("search")
    next.delete("status")
    next.delete("page")
    setSearchParams(next, { replace: true })
    setInputValue("")
  }

  const handleRefresh = async () => {
    await revalidate()
    toast.success("Funeral cases refreshed")
  }

  const handleCloseCreate = () => {
    setOpenCreate(false)
    if (prefillClientId) {
      const next = new URLSearchParams(searchParams)
      next.delete("client")
      setSearchParams(next, { replace: true })
    }
  }

  const handleApproved = (updated: FuneralCase) => {
    setCurrentCase(updated)
    revalidate()
  }

  return (
    <div className="p-5 h-full">
      <Header
        searchTerm={inputValue}
        onSearchChange={setInputValue}
        onSearchSubmit={handleSearchSubmit}
        onSearchClear={handleSearchClear}
        statusFilter={statusFilter}
        onStatusFilterChange={(value) => setStatus(value ?? "all")}
        onRefresh={handleRefresh}
        onCreate={() => setOpenCreate(true)}
        isLoading={isLoading}
        stats={cases.stats}
      />

      <FuneralCaseTableList
        cases={cases}
        setCases={setCases}
        setOpenView={setOpenView}
        setCurrentCase={setCurrentCase}
        searchTerm={searchTerm}
        statusFilter={statusFilter}
        onClearFilters={handleClearFilters}
        onCreate={() => setOpenCreate(true)}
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
        onEdit={
          canEdit
            ? () => {
                setOpenView(false)
                setOpenEdit(true)
              }
            : undefined
        }
        onApproved={handleApproved}
      />

      {currentCase && (
        <EditDeceasedProfileDialog
          open={openEdit}
          onOpenChange={(next) => {
            if (!next) {
              setOpenEdit(false)
              setCurrentCase(null)
            }
          }}
          funeralCase={currentCase}
          profile={currentCase.deceased_profile}
          onSaved={handleApproved}
        />
      )}
    </div>
  )
}

export default Index