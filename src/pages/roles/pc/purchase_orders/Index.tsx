import {
  fetchAllPO,
  fetchPendingPurchaseRequest,
} from "@/services/purchasing.service.ts"
import {
  Link,
  useLoaderData,
  useNavigate,
  useSearchParams,
  type LoaderFunctionArgs,
} from "react-router-dom"
import type {
  PurchaseOrder,
  PurchaseOrderPagination,
  Request,
} from "@/types/purchasing.type.ts"
import { PurchaseOrderTable } from "@/components/purchasing/purchase_orders/PurchaseOrderTable.tsx"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { useEffect, useState } from "react"
import SelectBulkPRDialog from "@/components/purchasing/purchase_orders/SelectBulkPRDialog"
import type { AxiosError } from "axios"
import { toast } from "sonner"
import SelectPRDialog from "@/components/purchasing/purchase_orders/SelectPRDialog"

// eslint-disable-next-line react-refresh/only-export-components
export const poIndexLoader = async ({ url }: LoaderFunctionArgs) => {
  try {
    const newURL = new URL(url)

    const status: PurchaseOrder["status"] =
      newURL.searchParams.get("status") ?? "pending"
    const page: string = newURL.searchParams.get("page") ?? "1"
    const search: string = newURL.searchParams.get("search") ?? ""

    const response = await fetchAllPO({ status, page, search })

    return response.data as PurchaseOrderPagination
  } catch (error) {
    console.error(error)
  }
}

const tabs = ["draft", "pending", "approved", "declined", "completed", "all"]

const Index = () => {
  const data = useLoaderData<PurchaseOrderPagination>()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const activeStatus = searchParams.get("status") ?? "pending"
  const poSearchParam = searchParams.get("search") ?? ""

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

  const handleTabChange = (status: string) => {
    if (status === activeStatus) return

    const params = new URLSearchParams(searchParams)
    params.set("status", status)
    params.delete("page")
    // Reset search when switching tabs so the user sees the full list per status
    params.delete("search")
    navigate(`?${params.toString()}`)
  }

  const handlePageChange = (page: number) => {
    const params = new URLSearchParams(searchParams)
    params.set("page", String(page))
    navigate(`?${params.toString()}`)
  }

  const handleSearch = (term: string) => {
    const params = new URLSearchParams(searchParams)

    if (term) {
      params.set("search", term)
    } else {
      params.delete("search")
    }

    // Reset to page 1 on every new search
    params.delete("page")

    navigate(`?${params.toString()}`, { replace: true })
  }

  return (
    <div className="space-y-5 p-5">
      <div className="flex items-center justify-end">
        <Link to="create">
          <Button className="cursor-pointer">Create PO</Button>
        </Link>
      </div>

      <Tabs
        value={activeStatus}
        onValueChange={handleTabChange}
        className="w-full"
      >
        <TabsList className="mb-2 h-auto gap-1">
          {tabs.map((tab) => (
            <TabsTrigger
              key={tab}
              value={tab}
              className="flex items-center gap-2 px-5 py-2.5"
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
              {tab === activeStatus && (
                <span
                  aria-hidden
                  className="h-2 w-2 rounded-full bg-blue-500"
                />
              )}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <PurchaseOrderTable
        purchaseOrders={data}
        onPageChange={handlePageChange}
        onSearch={handleSearch}
        initialSearch={poSearchParam}
      />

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
