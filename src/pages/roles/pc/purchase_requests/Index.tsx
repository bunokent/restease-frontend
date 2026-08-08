import { fetchPurchaseRequests } from "@/services/purchasing.service.ts"
import type { Request } from "@/types/purchasing.type.ts"
import { useLoaderData } from "react-router-dom"
import { PRCardList } from "@/components/purchasing/purchase_requests/PRCardList.tsx"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"

// eslint-disable-next-line react-refresh/only-export-components
export const purchaseRequestsLoader = async () => {
  try {
    const response = await fetchPurchaseRequests()
    return response.data || []
  } catch (error) {
    console.error(error)
    return []
  }
}

export interface PurchaseRequests extends Request {
  request_items_count: number
}

const tabs = ["all", "pending", "approved", "declined", "completed"]

const Index = () => {
  const data = useLoaderData<PurchaseRequests[]>()

  // Helper: Get filtered data for a specific status
  const getFilteredData = (status: string) => {
    if (status === "all") return data
    return data.filter((r) => r.status === status)
  }

  // Helper: Count items in each status
  const getCount = (status: string) => {
    if (status === "all") return data.length
    return data.filter((r) => r.status === status).length
  }

  return (
    <div className="p-5">
      <Tabs defaultValue="all" className="w-full">
        <TabsList className="mb-2">
          {tabs.map((tab) => (
            <TabsTrigger
              key={tab}
              value={tab}
              className="flex items-center gap-2"
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
              <Badge variant="secondary" className="ml-1">
                {getCount(tab)}
              </Badge>
            </TabsTrigger>
          ))}
        </TabsList>

        {tabs.map((tab) => (
          <TabsContent key={tab} value={tab}>
            <PRCardList requests={getFilteredData(tab)} />
          </TabsContent>
        ))}
      </Tabs>
    </div>
  )
}

export default Index
