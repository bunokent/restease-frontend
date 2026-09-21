// src/pages/purchasing/deliveries/Index.tsx
import DeliveryTable from "@/components/purchasing/deliveries/DeliveryTable"
import { fetchDeliveryIndex } from "@/services/purchasing.service"
import type { DeliveryPagination } from "@/types/purchasing.type"
import {
  useLoaderData,
  useNavigate,
  useSearchParams,
  type LoaderFunctionArgs,
} from "react-router-dom"

export const deliveryIndexLoader = async ({ url }: LoaderFunctionArgs) => {
  try {
    const dnSearch = url.searchParams.get("dn-search") ?? ""
    const page = url.searchParams.get("page") ?? "1"
    const response = await fetchDeliveryIndex({ dnSearch, page })

    return response.data as DeliveryPagination
  } catch (error) {
    console.error(error)
  }
}

const Index = () => {
  const data = useLoaderData<DeliveryPagination>()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const updateSearchParams = (
    updates: Record<string, string | null>,
    options: { replace?: boolean } = {}
  ) => {
    const params = new URLSearchParams(searchParams)

    Object.entries(updates).forEach(([key, value]) => {
      if (value === null || value === "") {
        params.delete(key)
      } else {
        params.set(key, value)
      }
    })

    navigate(
      { search: params.toString() },
      { replace: options.replace ?? false }
    )
  }

  const handleSearch = (term: string) => {
    updateSearchParams(
      { "dn-search": term || null, page: "1" },
      { replace: true }
    )
  }

  const handlePageChange = (page: number) => {
    updateSearchParams({ page: String(page) })
  }

  return (
    <div className="p-5">
      <DeliveryTable
        deliveries={data}
        initialSearch={searchParams.get("dn-search") ?? ""}
        onSearch={handleSearch}
        onPageChange={handlePageChange}
      />
    </div>
  )
}

export default Index
