import SupplierItemCreateForm from "@/components/purchasing/suppliers/items/SupplierItemCreateForm.tsx"
import { Link, useLoaderData } from "react-router-dom"
import type { Item, ItemDetail } from "@/types/purchasing.type.ts"
import { Button } from "@/components/ui/button.tsx"
import { ArrowLeft } from "lucide-react"

export interface ApiItems extends Item {
  item_details: ItemDetail[]
}

const Create = () => {
  const items = useLoaderData<ApiItems[]>()

  return (
    <div>
      <div className="mb-3 flex justify-start px-5 py-2">
        <Link to=".." relative="path">
          <Button className="cursor-pointer">
            <ArrowLeft />
          </Button>
        </Link>
      </div>
      <div className="p-5">
        <SupplierItemCreateForm apiItems={items} />
      </div>
    </div>
  )
}

export default Create
