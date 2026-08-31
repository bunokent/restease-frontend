import SupplierItemCreateForm from "@/components/purchasing/suppliers/items/SupplierItemCreateForm.tsx"
import { fetchRemainingItems } from "@/services/purchasing.service.ts"
import { Link, type LoaderFunctionArgs, useLoaderData } from "react-router-dom"
import type { Item, ItemDetail } from "@/types/purchasing.type.ts"
import { Button } from "@/components/ui/button.tsx"
import { ArrowLeft, ArrowLeftIcon } from "lucide-react"

// eslint-disable-next-line react-refresh/only-export-components
export const itemsLoader = async ({ params }: LoaderFunctionArgs) => {
  const id = params.id ?? ""
  try {
    const response = await fetchRemainingItems(id)

    return response.data
  } catch (error) {
    console.error(error)
  }
}

export interface ApiItems extends Item {
  item_details: ItemDetail[]
}

const Create = () => {
  const items = useLoaderData<ApiItems[]>()

  return (
    <div className="p-5">
      <div className="flex justify-start">
        <Link to=".." relative="path">
          <Button
            size="icon"
            className="w- mb-5 flex w-fit cursor-pointer gap-2 p-2 hover:border hover:border-border hover:bg-background hover:text-accent-foreground"
          >
            <ArrowLeftIcon className="h-5 w-5" />
            Return
          </Button>
        </Link>
      </div>
      <div>
        <SupplierItemCreateForm apiItems={items} />
      </div>
    </div>
  )
}

export default Create
