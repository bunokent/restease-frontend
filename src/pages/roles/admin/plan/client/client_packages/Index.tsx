import { useState } from "react"
import { useLoaderData, useRevalidator } from "react-router-dom"
import { LoaderPinwheel } from "lucide-react"
import type {
  Client,
  ClientPackage,
  ClientPackageDetail,
  TransferPackagePayload,
} from "@/types/plan.type"
import { fetchClientById, transferClientPackage, downloadTransferForm } from "@/services/plan.service"
import { useAuth } from "@/contexts/AuthContext"
import { formatPersonName } from "@/lib/string_helpers"
import { toast } from "sonner"

import Header from "@/components/plan/client_packages/Header"
import PackageCardList from "@/components/plan/client_packages/PackageCardList"
import PackageDetailsModal from "@/components/plan/client_packages/PackageDetailsModal"
import AddPackageModal from "@/components/plan/client_packages/AddPackageModal"
import ProcessPaymentModal from "@/components/plan/client_packages/ProcessPaymentModal"
import InvoicesModal from "@/components/plan/client_packages/InvoicesModal"
import EditPackageModal from "@/components/plan/client_packages/EditPackageModal"
import TransferPackageModal from "@/components/plan/clients/TransferPackageModal"

// Loader
export const clientPackagesLoader = async ({ params }: any) => {
  try {
    const clientId = params.id
    const client = await fetchClientById(clientId)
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

  const [selectedPackage, setSelectedPackage] =
    useState<ClientPackage | null>(null)
  const [selectedDetail, setSelectedDetail] =
    useState<ClientPackageDetail | null>(null)
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const [showAddPackageModal, setShowAddPackageModal] = useState(false)
  const [showPackageDetails, setShowPackageDetails] = useState(false)
  const [showInvoicesModal, setShowInvoicesModal] = useState(false)
  const [showEditPackageModal, setShowEditPackageModal] = useState(false)

  const [showTransferPackageModal, setShowTransferPackageModal] = useState(false)
  const [transferPackageTarget, setTransferPackageTarget] =
    useState<ClientPackage | null>(null)
  const [isDownloading, setIsDownloading] = useState(false)
  const [confirmingTransfer, setConfirmingTransfer] = useState(false)


  const isLoading = state === "loading"
  const packages = client.packages || []
  const clientName = formatPersonName(client) || "Client"

  /* ---------- Formatters ---------- */
  const formatDate = (dateString: string | null | undefined): string => {
    if (!dateString) return "N/A"
    try {
      const date = new Date(dateString)
      if (isNaN(date.getTime())) return dateString
      return date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    } catch {
      return dateString
    }
  }

  const formatCurrency = (
    amount: number | string | undefined
  ): string => {
    if (!amount) return "₱0.00"
    const num =
      typeof amount === "string"
        ? parseFloat(amount.replace(/,/g, ""))
        : amount
    if (isNaN(num)) return "₱0.00"
    return `₱${num.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`
  }

  /* ---------- Handlers ---------- */
  const handleViewPackage = (pkg: ClientPackage): void => {
    setSelectedPackage(pkg)
    setShowPackageDetails(true)
  }

  const handleProcessPayment = (pkg: ClientPackage): void => {
    setSelectedPackage(pkg)
    setShowPaymentModal(true)
  }

  const handlePaymentSuccess = () => {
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

  const handleOpenTransfer = (pkg: ClientPackage) => {
  setTransferPackageTarget(pkg)
  setShowTransferPackageModal(true)
  }

  const handleDownloadTransferForm = async (pkg: ClientPackage) => {
    try {
      setIsDownloading(true)

      const blob = await downloadTransferForm(client.id, pkg.id)

      // Trigger the browser download
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `transfer-form-${client.l_name}-${pkg.id}.pdf`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
    } catch (error) {
      toast.error("Failed to download transfer form")
    } finally {
      setIsDownloading(false)
    }
  }

  const handleConfirmTransfer = async (
    pkg: ClientPackage,
    payload: TransferPackagePayload
  ) => {
    try {
      setConfirmingTransfer(true)

      await transferClientPackage(client.id, pkg.id, payload)

      toast.success("Package transferred successfully")
      setShowTransferPackageModal(false)
      setTransferPackageTarget(null)

      revalidate()
    } catch (error) {
      toast.error("Transfer failed")
    } finally {
      setConfirmingTransfer(false)
    }
  }

  /* ---------- Loading guard ---------- */
  if (isLoading && packages.length === 0) {
    return (
      <div className="flex h-full w-full items-center justify-center">
        <LoaderPinwheel className="animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-6 p-5">
      <Header
        client={client}
        packages={packages}
        prefix={prefix}
        onAddPackage={() => setShowAddPackageModal(true)}
        isRefreshing={isLoading}
      />

      <PackageCardList
        packages={packages}
        onViewPackage={handleViewPackage}
        onProcessPayment={handleProcessPayment}
        onViewInvoices={handleViewInvoices}
        onEditPackage={handleEditPackage}
        onTransferPackage={handleOpenTransfer}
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
          revalidate()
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
          revalidate()
        }}
      />

      <TransferPackageModal
        open={showTransferPackageModal}
        onClose={() => {
          setShowTransferPackageModal(false)
          setTransferPackageTarget(null)
        }}
        client={client}
        clientPackage={transferPackageTarget}
        onDownload={handleDownloadTransferForm}
        onConfirm={handleConfirmTransfer}
        submitting={isDownloading || confirmingTransfer}
      />
    </div>
  )
}

export default Index