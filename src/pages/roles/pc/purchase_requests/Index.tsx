// src/pages/purchasing/purchase_requests/Index.tsx
import { fetchPurchaseRequests } from "@/services/purchasing.service.ts"
import type { PurchaseRequestPagination } from "@/types/purchasing.type.ts"
import {
  useLoaderData,
  useNavigate,
  useSearchParams,
  type LoaderFunctionArgs,
} from "react-router-dom"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { PRTable } from "@/components/purchasing/purchase_requests/PRTable"

const tabs = ["pending", "approved", "declined", "completed", "all"]

export const purchaseRequestsLoader = async ({
  request,
}: LoaderFunctionArgs) => {
  const url = new URL(request.url)
  const status = url.searchParams.get("status") ?? "pending"
  const page = url.searchParams.get("page") ?? "1"
  const search = url.searchParams.get("search") ?? ""

  try {
    const response = await fetchPurchaseRequests({ status, page, search })
    return response.data as PurchaseRequestPagination
  } catch (error) {
    console.error(error)
    return null
  }
}

const Index = () => {
  const data = useLoaderData() as PurchaseRequestPagination | null
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const activeTab = searchParams.get("status") ?? "pending"
  const prSearchParam = searchParams.get("search") ?? ""

  const handleTabChange = (value: string) => {
    const params = new URLSearchParams(searchParams)
    params.set("status", value)
    params.set("page", "1")
    // Reset search when switching tabs so the user sees the full list
    params.delete("search")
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
    <div className="p-5">
      <Tabs
        value={activeTab}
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
              {tab === activeTab && (
                <span
                  aria-hidden
                  className="h-2 w-2 rounded-full bg-blue-500"
                />
              )}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value={activeTab}>
          {data ? (
            <PRTable
              pagination={data}
              onSearch={handleSearch}
              initialSearch={prSearchParam}
            />
          ) : (
            <div className="p-4 text-muted-foreground">No data</div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}

export default Index
