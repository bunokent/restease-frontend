import {
  fetchAllPO,
  fetchPendingPurchaseRequest,
} from "@/services/purchasing.service.ts"
import { Link, useLoaderData } from "react-router-dom"
import type { PurchaseOrder } from "@/types/purchasing.type.ts"
import { PurchaseOrderTable } from "@/components/purchasing/purchase_orders/PurchaseOrderTable.tsx"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge.tsx"
import { Button } from "@/components/ui/button"
import { useEffect, useState } from "react"
import SelectBulkPRDialog from "@/components/purchasing/purchase_orders/SelectBulkPRDialog"
import type { Request } from "@/types/purchasing.type.ts"
import type { AxiosError } from "axios"
import { toast } from "sonner"
import SelectPRDialog from "@/components/purchasing/purchase_orders/SelectPRDialog"

// eslint-disable-next-line react-refresh/only-export-components
export const poIndexLoader = async () => {
  try {
    const response = await fetchAllPO()

    return response.data
  } catch (error) {
    console.error(error)
  }
}

const tabs = ["pending", "draft", "declined", "approved", "completed", "all"]

const Index = () => {
  const data = useLoaderData<PurchaseOrder[]>()
  const [openPO, setOpenPO] = useState<boolean>(false)
  const [openBulkPO, setOpenBulkPO] = useState<boolean>(false)
  const [selectedIds, setSelectedIds] = useState<Request["id"][]>([])
  const [selectedId, setSelectedId] = useState<Request["id"] | null>(null)
  const [prData, setPrData] = useState<Request[]>([])

  useEffect(() => {
    if (!openBulkPO && !openPO) return

    async function getData() {
      try {
        const response = await fetchPendingPurchaseRequest()
        setPrData(response.data)
      } catch (error) {
        const axiosError = error as AxiosError<{ message?: string }>
        if (axiosError.response && axiosError.response.status >= 400) {
          toast.error(axiosError.response?.data?.message)
        }
      }
    }

    getData()
  }, [openBulkPO, openPO])

  function getPObyStatus(status: string): PurchaseOrder[] {
    if (data?.length === 0) {
      return []
    }

    if (status === "all") return data

    return data.filter((po) => po.status === status)
  }

  return (
    <div className="p-5">
      <div className="flex justify-end gap-2">
        {/* <Button onClick={() => setOpenPO(true)}>Create PO</Button>
        <Button onClick={() => setOpenBulkPO(true)} className="cursor-pointer">
          Create PO
        </Button> */}
        <Link to="create">
          <Button>Create PO</Button>
        </Link>
      </div>
      <Tabs defaultValue="pending">
        <TabsList>
          {tabs.map((tab) => (
            <TabsTrigger value={tab} key={tab}>
              {tab.charAt(0).toUpperCase() + tab.slice(1).toLowerCase()}
              <Badge variant="default">{getPObyStatus(tab)?.length}</Badge>
            </TabsTrigger>
          ))}
        </TabsList>
        {tabs.map((tab) => (
          <TabsContent value={tab} key={tab}>
            <PurchaseOrderTable purchaseOrders={getPObyStatus(tab)} />
          </TabsContent>
        ))}
      </Tabs>

      <SelectPRDialog
        data={prData}
        open={openPO}
        selectedId={selectedId}
        setOpen={setOpenPO}
        setSelectedId={setSelectedId}
      />

      <SelectBulkPRDialog
        data={prData}
        open={openBulkPO}
        selectedIds={selectedIds}
        setOpen={setOpenBulkPO}
        setSelectedIds={setSelectedIds}
      />
    </div>
  )
}

export default Index
