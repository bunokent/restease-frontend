import { fetchAllPO } from "@/services/purchasing.service.ts"
import { useLoaderData } from "react-router-dom"
import type { PurchaseOrder } from "@/types/purchasing.type.ts"
import { PurchaseOrderCardList } from "@/components/purchasing/purchase_orders/PurchaseOrderCardList.tsx"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge.tsx"

// eslint-disable-next-line react-refresh/only-export-components
export const poIndexLoader = async () => {
  try {
    const response = await fetchAllPO()

    console.log(response)
    return response.data
  } catch (error) {
    console.error(error)
  }
}

const tabs = ["all", "pending", "declined", "approved", "completed"]

const Index = () => {
  const data = useLoaderData<PurchaseOrder[]>()

  function getPObyStatus(status: string): PurchaseOrder[] {
    if (data?.length === 0) {
      return []
    }

    if (status === "all") return data

    return data.filter((po) => po.status === status)
  }

  return (
    <div className="p-5">
      <Tabs defaultValue="account">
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
            <PurchaseOrderCardList purchaseOrders={getPObyStatus(tab)} />
          </TabsContent>
        ))}
      </Tabs>
    </div>
  )
}

export default Index
