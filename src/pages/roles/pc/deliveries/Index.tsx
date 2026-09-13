import CreateDeliveryForm from "@/components/purchasing/deliveries/CreateDeliveryForm"
import SelectPODialog from "@/components/purchasing/deliveries/SelectPODialog"
import { Button } from "@/components/ui/button"
import {
  fetchApprovedPO,
  fetchCreateIndex,
} from "@/services/purchasing.service"
import type { PurchaseOrder } from "@/types/purchasing.type"
import type { AxiosError } from "axios"
import { Construction } from "lucide-react"
import { useEffect, useState } from "react"
import { toast } from "sonner"

const Index = () => {
  const [POData, setPOData] = useState<PurchaseOrder[]>([])
  const [openSelect, setOpenSelect] = useState(false)
  const [openCreate, setOpenCreate] = useState(false)
  const [selectedId, setSelectedId] = useState<PurchaseOrder["id"] | null>(null)
  const [selectedPO, setSelectedPO] = useState<PurchaseOrder | null>(null)

  useEffect(() => {
    if (!openSelect) return
    let cancelled = false

    async function getPOData() {
      try {
        const response = await fetchApprovedPO()
        if (!cancelled) setPOData(response.data)
      } catch (error) {
        const axiosError = error as AxiosError<{ message: string }>
        if (
          !cancelled &&
          axiosError.response &&
          axiosError.response.status >= 400
        ) {
          toast.error(axiosError.response.data?.message)
        }
      }
    }

    getPOData()
    return () => {
      cancelled = true
    }
  }, [openSelect])

  useEffect(() => {
    if (!openCreate || !selectedId) return
    let cancelled = false

    async function getSelectedPO() {
      try {
        const response = await fetchCreateIndex(selectedId!)
        if (!cancelled) setSelectedPO(response.data)
      } catch (error) {
        const axiosError = error as AxiosError<{ message: string }>
        if (
          !cancelled &&
          axiosError.response &&
          axiosError.response.status >= 400
        ) {
          toast.error(axiosError.response.data?.message)
        }
      }
    }

    getSelectedPO()
    return () => {
      cancelled = true
    }
  }, [openCreate, selectedId])

  return (
    <div className="p-5">
      <div className="flex justify-end">
        <Button
          className="cursor-pointer"
          onClick={() => setOpenSelect(true)}
          disabled={true}
        >
          Create Delivery
        </Button>
      </div>

      <SelectPODialog
        setOpenCreate={setOpenCreate}
        setSelectedId={setSelectedId}
        selectedId={selectedId}
        data={POData}
        open={openSelect}
        setOpen={setOpenSelect}
      />

      {openCreate && selectedPO && (
        <div className="mt-6 text-sm text-muted-foreground">
          Selected PO: {selectedPO.po_number}
        </div>
      )}

      {selectedPO && (
        <CreateDeliveryForm
          open={openCreate}
          setOpen={setOpenCreate}
          purchaseOrder={selectedPO}
        />
      )}

      {/* ─── Under Construction ─────────────────────────────────── */}
      <div className="mt-6 flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-amber-300 bg-amber-50/50 px-6 py-16 text-center dark:border-amber-700 dark:bg-amber-950/20">
        <div className="mb-5 rounded-full bg-amber-100 p-4 dark:bg-amber-900/40">
          <Construction
            className="h-12 w-12 text-amber-500 dark:text-amber-400"
            strokeWidth={1.5}
          />
        </div>

        <h3 className="mb-2 text-lg font-semibold text-gray-900 dark:text-white">
          Under Construction
        </h3>

        <p className="mb-1 max-w-md text-sm text-gray-600 dark:text-gray-400">
          The delivery listing is currently being built.
        </p>

        <p className="mb-6 max-w-md text-xs text-gray-500 dark:text-gray-500">
          Creating deliveries works — browsing and reviewing them will be
          available soon.
        </p>

        <span className="inline-flex items-center rounded-full border border-amber-300 bg-amber-100 px-3 py-1 text-xs font-medium text-amber-700 dark:border-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
          Coming soon
        </span>
      </div>
    </div>
  )
}

export default Index
