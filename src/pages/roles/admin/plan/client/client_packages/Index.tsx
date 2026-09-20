import { useState } from "react"
import { useLoaderData, useRevalidator, Link } from "react-router-dom"
import { 
  Package, 
  Plus, 
  ArrowLeft, 
  LoaderPinwheel,
  Calendar,
  Users,
  Phone,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import type { Client, ClientPackage, ClientPackageDetail } from "@/types/plan.type"
import { fetchClientById } from "@/services/plan.service"
import PackageCardList from "@/components/plan/client_packages/PackageCardList"
import PackageDetailsModal from "@/components/plan/client_packages/PackageDetailsModal"
import AddPackageModal from "@/components/plan/client_packages/AddPackageModal"
import ProcessPaymentModal from "@/components/plan/client_packages/ProcessPaymentModal"
import InvoicesModal from "@/components/plan/client_packages/InvoicesModal"
import EditPackageModal from "@/components/plan/client_packages/EditPackageModal"
import { useAuth } from "@/contexts/AuthContext";

// Loader
export const clientPackagesLoader = async ({ params }: any) => {
  try {
    const clientId = params.id
    const client = await fetchClientById(Number(clientId))

    return client
  } catch (error) {
    console.error("Failed to fetch client packages:", error)
    throw new Error("Failed to load client packages")
  }
}

const Index = () => {
  const client = useLoaderData() as Client
  const { revalidate, state } = useRevalidator()
  const { user } = useAuth()
  const prefix = user!.active_role === "admin" ? "/admin" : "/frontdesk"
  
  const [selectedPackage, setSelectedPackage] = useState<ClientPackage | null>(null)
  const [selectedDetail, setSelectedDetail] = useState<ClientPackageDetail | null>(null)
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const [showAddPackageModal, setShowAddPackageModal] = useState(false)
  const [showPackageDetails, setShowPackageDetails] = useState(false)
  const [showInvoicesModal, setShowInvoicesModal] = useState(false)
  const [showEditPackageModal, setShowEditPackageModal] = useState(false)

  const isLoading = state === "loading"
  const packages = client.packages || []
  const clientName = client.full_name || `${client.f_name} ${client.l_name}`

  const formatDate = (dateString: string | null | undefined): string => {
    if (!dateString) return "N/A"
    try {
      const date = new Date(dateString)
      if (isNaN(date.getTime())) return dateString
      return date.toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric' 
      })
    } catch {
      return dateString
    }
  }

  const formatCurrency = (amount: number | string | undefined): string => {
    if (!amount) return "₱0.00"
    const num = typeof amount === 'string' ? parseFloat(amount.replace(/,/g, '')) : amount
    if (isNaN(num)) return "₱0.00"
    return `₱${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  }

  const handleViewPackage = (pkg: ClientPackage): void => {
    setSelectedPackage(pkg)
    setShowPackageDetails(true)
  }

  const handleProcessPayment = (pkg: ClientPackage): void => {
    setSelectedPackage(pkg)
    setShowPaymentModal(true)
  }

  const handlePaymentSuccess = () => {
    // Revalidate to refresh data
    revalidate()
  }

  const handleViewInvoices = (detail: ClientPackageDetail): void => {
    setSelectedDetail(detail)
    setShowInvoicesModal(true)
  }

  const handleEditPackage = (pkg: ClientPackage): void => {
    setSelectedPackage(pkg)
    setShowEditPackageModal(true)
  }

  if (isLoading && packages.length === 0) {
    return (
      <div className="flex h-full w-full items-center justify-center">
        <LoaderPinwheel className="animate-spin" />
      </div>
    )
  }

  return (
    <div className="p-5 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Link to={`${prefix}/clients`}>
              <Button variant="ghost" size="sm" className="gap-2">
                <ArrowLeft className="h-4 w-4" />
                Back to Clients
              </Button>
            </Link>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2 mt-2">
            <Package className="h-6 w-6" />
            {clientName}'s Packages
            <span className="ml-2 text-sm font-normal text-gray-500">
              ({packages.length})
            </span>
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Manage client subscriptions and packages
          </p>
        </div>
        <Button 
          onClick={() => setShowAddPackageModal(true)}
          className="cursor-pointer bg-blue-600 hover:bg-blue-700 text-white"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Package
        </Button>
      </div>

      {/* Client Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Users className="h-4 w-4" />
              <span>Status</span>
            </div>
            <p className="text-lg font-semibold mt-1">
              <Badge variant={client.status === 'active' ? 'default' : 'secondary'}>
                {client.status?.toUpperCase() || 'N/A'}
              </Badge>
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Phone className="h-4 w-4" />
              <span>Contact</span>
            </div>
            <p className="text-sm font-medium mt-1 truncate">{client.contact_number || 'N/A'}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Calendar className="h-4 w-4" />
              <span>Age</span>
            </div>
            <p className="text-lg font-semibold mt-1">{client.age || 'N/A'} years old</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Package className="h-4 w-4" />
              <span>Active Packages</span>
            </div>
            <p className="text-lg font-semibold mt-1">
              {packages.filter((p: ClientPackage) => p.status === 'active').length}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Package Cards */}
      <PackageCardList
        packages={packages}
        onViewPackage={handleViewPackage}
        onProcessPayment={handleProcessPayment}
        onViewInvoices={handleViewInvoices}
        onEditPackage={handleEditPackage}
      />

      {/* Modals */}
      <PackageDetailsModal
        open={showPackageDetails}
        onOpenChange={setShowPackageDetails}
        selectedPackage={selectedPackage}
        formatDate={formatDate}
        formatCurrency={formatCurrency}
      />

      <AddPackageModal
        open={showAddPackageModal}
        onOpenChange={setShowAddPackageModal}
        clientId={client.id}
        clientName={clientName}
        onSuccess={() => {
          revalidate()  // Refresh the packages list
        }}
      />

      <ProcessPaymentModal
        open={showPaymentModal}
        onOpenChange={setShowPaymentModal}
        selectedPackage={selectedPackage}
        formatCurrency={formatCurrency}
        onSuccess={handlePaymentSuccess}
      />

      <InvoicesModal
        open={showInvoicesModal}
        onOpenChange={setShowInvoicesModal}
        selectedDetail={selectedDetail}
        packages={packages}
        formatDate={formatDate}
        formatCurrency={formatCurrency}
      />

      <EditPackageModal
        open={showEditPackageModal}
        onClose={() => setShowEditPackageModal(false)}
        clientPackage={selectedPackage}
        onSuccess={() => {
          // Refresh package data
          revalidate()
        }}
      />
    </div>
  )
}

export default Index