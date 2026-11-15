import { ItemDetailsInventory } from "@/components/inventory/items/ItemDetailsInventory"
import { Button } from "@/components/ui/button"
import { useGoBack } from "@/hooks/useGoBack"
import { fetchItem } from "@/services/inventory.service"
import type { ItemDetail } from "@/types/purchasing.type"
import { ArrowLeftIcon } from "lucide-react"
import { useEffect, useState } from "react"
import { useLoaderData, type LoaderFunctionArgs } from "react-router-dom"

// eslint-disable-next-line react-refresh/only-export-components
export const inventoryItemLoader = async ({
  request,
  params,
}: LoaderFunctionArgs) => {
  try {
    const id = params.id ?? ""
    const url = new URL(request.url)
    const month = url.searchParams.get("month") || undefined
    const year = url.searchParams.get("year") || undefined
    const page = url.searchParams.get("page") || undefined
    const response = await fetchItem(id, { month, year, page })

    return response.data
  } catch (error) {
    console.error(error)
  }
}

const Details = () => {
  const data = useLoaderData<ItemDetail>()
  const [openUpdate, setOpenUpdate] = useState<boolean>(false)
  const [openAdjust, setOpenAdjust] = useState<boolean>(false)
  const [item, setItem] = useState<ItemDetail | null>(data)
  const back = useGoBack()

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (data) setItem(data)
  }, [data])

  return (
    <div className="p-5">
      <div>
        <Button
          size="icon"
          className="w- mb-2 flex w-fit cursor-pointer gap-2 p-2 hover:border hover:border-border hover:bg-background hover:text-accent-foreground"
          onClick={back}
        >
          <ArrowLeftIcon className="h-5 w-5" />
          Return
        </Button>
        <div>
          <ItemDetailsInventory
            openUpdate={openUpdate}
            setOpenUpdate={setOpenUpdate}
            setOpenAdjust={setOpenAdjust}
            openAdjust={openAdjust}
            item={item}
            setItem={setItem}
          />
        </div>
      </div>
    </div>
  )
}

export default Details
