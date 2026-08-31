import { useState } from "react"
import { useLoaderData, useRevalidator } from "react-router-dom"
import { LoaderPinwheel } from "lucide-react"
import { toast } from "sonner"
import ClientTableList from "@/components/plan/clients/ClientTableList"
import EnrollClientModal from "@/components/plan/clients/EnrollClientModal"
import ViewClientModal from "@/components/plan/clients/ViewClientModal"
import EditClientModal from "@/components/plan/clients/EditClientModal"
import type { Client } from "@/types/plan.type"
import Header from "@/components/plan/clients/Header"
import { fetchClients } from "@/services/plan.service" 

export const clientsLoader = async () => {
  try {
    return await fetchClients()
  } catch (error) {
    console.error("Failed to fetch clients:", error)
    throw new Error("Failed to load clients")
  }
}

const Index = () => {
  const clients = useLoaderData() as Client[]
  const { revalidate, state } = useRevalidator()

  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [openEnroll, setOpenEnroll] = useState(false)
  const [openView, setOpenView] = useState(false)
  const [openEdit, setOpenEdit] = useState(false)
  const [currentClient, setCurrentClient] = useState<Client | null>(null)

  const isLoading = state === "loading"

  const filteredClients = clients.filter((client) => {
    const term = searchTerm.toLowerCase().trim()

    const matchesSearch =
      !term ||
      client.f_name?.toLowerCase().includes(term) ||
      client.l_name?.toLowerCase().includes(term) ||
      `${client.f_name} ${client.l_name}`.toLowerCase().includes(term) ||
      client.contact_number?.includes(term)

    const matchesStatus =
      statusFilter === "all" ||
      client.status?.toLowerCase() === statusFilter.toLowerCase()

    return matchesSearch && matchesStatus
  })

  const handleRefresh = async () => {
    await revalidate()
    toast.success("Clients refreshed")
  }

  const handleClearFilters = () => {
    setSearchTerm("")
    setStatusFilter("all")
  }

  if (isLoading && clients.length === 0) {
    return (
      <div className="flex h-full w-full items-center justify-center">
        <LoaderPinwheel className="animate-spin" />
      </div>
    )
  }

  return (
    <div className="p-5 h-full">
      <Header
        onEnrollClick={() => setOpenEnroll(true)}
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        onRefresh={handleRefresh}
        isLoading={isLoading}
      />

      <ClientTableList
        clients={filteredClients}
        setOpenEnroll={setOpenEnroll}
        setOpenView={setOpenView}
        setCurrentClient={setCurrentClient}
        onRefresh={revalidate}
        searchTerm={searchTerm}
        statusFilter={statusFilter}
        onClearFilters={handleClearFilters}
      />

      {/* Modals */}
      <EnrollClientModal
        open={openEnroll}
        onClose={() => setOpenEnroll(false)}
        onSuccess={() => {
          setOpenEnroll(false)
          revalidate()
        }}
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