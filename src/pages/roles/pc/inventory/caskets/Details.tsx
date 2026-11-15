import { CasketDetailsInventory } from "@/components/inventory/caskets/CasketDetailsInventory"
import { Button } from "@/components/ui/button"
import { useGoBack } from "@/hooks/useGoBack"
import { fetchCasket } from "@/services/inventory.service"
import type { Casket } from "@/types/inventory.type"
import { ArrowLeftIcon } from "lucide-react"
import { useLoaderData, type LoaderFunctionArgs } from "react-router-dom"

// eslint-disable-next-line react-refresh/only-export-components
export const inventoryCasketLoader = async ({
  request,
  params,
}: LoaderFunctionArgs) => {
  try {
    const id = params.id ?? ""
    const url = new URL(request.url)
    const month = url.searchParams.get("month") || undefined
    const year = url.searchParams.get("year") || undefined
    const page = url.searchParams.get("page") || undefined
    const response = await fetchCasket(id, { month, year, page })
    return response.data as Casket
  } catch (error) {
    console.error(error)
  }
}
const Details = () => {
  const data = useLoaderData<Casket>()
  const back = useGoBack()
  return (
    <div className="p-5">
      <Button
        size="icon"
        className="w- mb-2 flex w-fit cursor-pointer gap-2 p-2 hover:border hover:border-border hover:bg-background hover:text-accent-foreground"
        onClick={back}
      >
        <ArrowLeftIcon className="h-5 w-5" />
        Return
      </Button>

      <div className="p-6">
        <CasketDetailsInventory casket={data} />
      </div>
    </div>
  )
}

export default Details
