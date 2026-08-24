// pages/roles/admin/plan/Index.tsx

import { useState, useEffect } from "react"
import { Users, UserPlus, LoaderPinwheel, Inbox, RefreshCw, Search, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"
import ClientCardList from "@/components/plan/ClientCardList"
import EnrollClientModal from "@/components/plan/EnrollClientModal"
import ViewClientModal from "@/components/plan/ViewClientModal"
import EditClientModal from "@/components/plan/EditClientModal"
import { fetchClients } from "@/services/plan.service"
import type { Client } from "@/types/plan.type"

const Index = () => {
  const [clients, setClients] = useState<Client[]>([])
  const [filteredClients, setFilteredClients] = useState<Client[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [openEnroll, setOpenEnroll] = useState(false)
  const [openView, setOpenView] = useState(false)
  const [openEdit, setOpenEdit] = useState(false)
  const [currentClient, setCurrentClient] = useState<Client | null>(null)

  const fetchData = async () => {
    try {
      setLoading(true)
      const data = await fetchClients()
      setClients(data)
      setFilteredClients(data)
    } catch (error) {
      toast.error("Failed to fetch clients")
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  useEffect(() => {
    let filtered = clients

    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase().trim()
      filtered = filtered.filter(
        (client) =>
          client.f_name?.toLowerCase().includes(term) ||
          client.l_name?.toLowerCase().includes(term) ||
          `${client.f_name} ${client.l_name}`.toLowerCase().includes(term) ||
          client.contact_number?.includes(term)
      )
    }

    if (statusFilter !== "all") {
      filtered = filtered.filter(
        (client) => client.status?.toLowerCase() === statusFilter.toLowerCase()
      )
    }

    setFilteredClients(filtered)
  }, [searchTerm, statusFilter, clients])

  const handleRefresh = async () => {
    await fetchData()
    toast.success("Clients refreshed")
  }

  const handleClearFilters = () => {
    setSearchTerm("")
    setStatusFilter("all")
  }

  if (loading) {
    return (
       <div className="flex h-full w-full items-center justify-center">
          <LoaderPinwheel className="animate-spin" />
        </div>
    )
  }

  return (
    <div className="p-5">
      {/* Header */}
      <div className="mb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Users className="h-6 w-6" />
            Client Management
            <span className="ml-2 text-sm font-normal text-gray-500">
              ({filteredClients.length})
            </span>
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Manage client subscriptions and enrollments
          </p>
        </div>
        <Button
          onClick={() => setOpenEnroll(true)}
          className="cursor-pointer bg-blue-600 hover:bg-blue-700 text-white"
        >
          <UserPlus className="h-4 w-4 mr-2" />
          Enroll New Client
        </Button>
      </div>

      {/* Search & Filters */}
      <div className="mb-4 flex flex-col sm:flex-row gap-3">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search clients..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-10 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-800 dark:border-gray-700 dark:text-white"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm("")}
              className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <div className="flex gap-2">
          {["all", "active", "inactive"].map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-4 py-2 rounded-lg capitalize text-sm font-medium transition-colors ${
                statusFilter === status
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
              }`}
            >
              {status === "all" ? "All" : status}
            </button>
          ))}
          <Button
            variant="outline"
            size="icon"
            onClick={handleRefresh}
            className="cursor-pointer"
          >
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Empty States */}
      {clients.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-200 bg-gray-50/50 px-6 py-16 text-center dark:border-gray-700 dark:bg-gray-800/30">
          <Users className="h-16 w-16 text-gray-400 mb-4" strokeWidth={1.5} />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            No Clients Enrolled
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 max-w-md mb-6">
            Get started by enrolling your first client.
          </p>
          <Button
            onClick={() => setOpenEnroll(true)}
            className="cursor-pointer bg-blue-600 hover:bg-blue-700 text-white"
          >
            <UserPlus className="h-4 w-4 mr-2" />
            Enroll Your First Client
          </Button>
        </div>
      ) : filteredClients.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-200 bg-gray-50/50 px-6 py-16 text-center dark:border-gray-700 dark:bg-gray-800/30">
          <Inbox className="h-12 w-12 text-amber-500 mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            No Results Found
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 max-w-md mb-6">
            No clients match your search criteria.
          </p>
          {(searchTerm || statusFilter !== "all") && (
            <Button
              variant="outline"
              onClick={handleClearFilters}
              className="cursor-pointer"
            >
              Clear Filters
            </Button>
          )}
        </div>
      ) : (
        <ClientCardList
          clients={filteredClients}
          setOpenEnroll={setOpenEnroll}
          setOpenView={setOpenView}
          setOpenEdit={setOpenEdit}
          setCurrentClient={setCurrentClient}
          onRefresh={handleRefresh}
        />
      )}

      {/* Modals */}
      <EnrollClientModal
        open={openEnroll}
        onClose={() => setOpenEnroll(false)}
        onSuccess={() => {
          setOpenEnroll(false)
          fetchData()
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
          fetchData()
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
          fetchData()
        }}
      />
    </div>
  )
}

export default Index