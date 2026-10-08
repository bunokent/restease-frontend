import { useEffect, useState } from "react"
import { useLoaderData, useRevalidator, useSearchParams } from "react-router-dom"
import { LoaderPinwheel } from "lucide-react"
import { toast } from "sonner"
import ClientTableList from "@/components/plan/clients/ClientTableList"
import ViewClientModal from "@/components/plan/clients/ViewClientModal"
import EditClientModal from "@/components/plan/clients/EditClientModal"
import type { Client, ClientPagination } from "@/types/plan.type"
import Header from "@/components/plan/clients/Header"
import { fetchClients } from "@/services/plan.service"

export const clientsLoader = async () => {
  try {
    return await fetchClients("")
  } catch (error) {
    console.error("Failed to fetch clients:", error)
    throw new Error("Failed to load clients")
  }
}

const Index = () => {
  const loaded = useLoaderData() as ClientPagination
  const { revalidate, state } = useRevalidator()
  const [searchParams, setSearchParams] = useSearchParams()

  const [clients, setClients] = useState<ClientPagination>(loaded)

  // Committed values (what's in the URL)
  const searchTerm = searchParams.get("search") ?? ""
  const statusFilter = searchParams.get("status") ?? "all"

  // Draft input — updated on every keystroke, doesn't touch the URL
  const [inputValue, setInputValue] = useState(searchTerm)

  // Keep the draft in sync if the URL changes externally (back/forward, clear)
  useEffect(() => {
    setInputValue(searchTerm)
  }, [searchTerm])

  const [openView, setOpenView] = useState(false)
  const [openEdit, setOpenEdit] = useState(false)
  const [currentClient, setCurrentClient] = useState<Client | null>(null)

  const isLoading = state === "loading"

  useEffect(() => {
    setClients(loaded)
  }, [loaded])

  /** Commit the current input value to the URL (triggers the fetch). */
  const commitSearch = (value: string) => {
    const next = new URLSearchParams(searchParams)
    next.delete("page")
    const trimmed = value.trim()
    if (trimmed) next.set("search", trimmed)
    else next.delete("search")
    setSearchParams(next, { replace: true })
  }

  const handleSearchSubmit = () => {
    // Avoid a redundant navigation if nothing changed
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

  const handleRefresh = async () => {
    await revalidate()
    toast.success("Clients refreshed")
  }

  const handleClearFilters = () => {
    const next = new URLSearchParams(searchParams)
    next.delete("search")
    next.delete("status")
    next.delete("page")
    setSearchParams(next, { replace: true })
    setInputValue("")
  }

  if (isLoading && (!clients || clients.data.length === 0)) {
    return (
      <div className="flex h-full w-full items-center justify-center">
        <LoaderPinwheel className="animate-spin" />
      </div>
    )
  }

  return (
    <div className="p-5 h-full">
      <Header
        searchTerm={inputValue}
        onSearchChange={setInputValue}
        onSearchSubmit={handleSearchSubmit}
        onSearchClear={handleSearchClear}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatus}
        onRefresh={handleRefresh}
        isLoading={isLoading}
        stats={clients.stats}
      />

      <ClientTableList
        clients={clients}
        setClients={setClients}
        setOpenView={setOpenView}
        setCurrentClient={setCurrentClient}
        searchTerm={searchTerm}
        statusFilter={statusFilter}
        onClearFilters={handleClearFilters}
      />

      <ViewClientModal
        open={openView}
        client={currentClient}
        onClose={() => {
          setOpenView(false)
          setCurrentClient(null)
        }}
        onEdit={() => {
          setOpenView(false)
          setOpenEdit(true)
        }}
        onSuccess={() => {
          revalidate()
        }}
      />

      <EditClientModal
        open={openEdit}
        client={currentClient}
        onClose={() => {
          setOpenEdit(false)
          setCurrentClient(null)
        }}
        onSuccess={() => {
          setOpenEdit(false)
          setCurrentClient(null)
          revalidate()
        }}
      />
    </div>
  )
}

export default Index