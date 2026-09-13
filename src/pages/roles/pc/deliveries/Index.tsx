import CreateDeliveryForm from "@/components/purchasing/deliveries/CreateDeliveryForm"
import SelectPODialog from "@/components/purchasing/deliveries/SelectPODialog"
import { Button } from "@/components/ui/button"
import UnderConstruction from "@/components/UnderConstruction"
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
      {/* <div className="flex justify-end">
        <Button
          className="cursor-pointer"
          onClick={() => setOpenSelect(true)}
          disabled={true}
        >
          Create Delivery
        </Button>
      </div>
 */}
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

      <UnderConstruction />
    </div>
  )
}

export default Index
