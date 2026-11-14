import { Link, useLoaderData } from "react-router-dom"
import type { SupplierItemsPageData } from "@/pages/roles/pc/supplier/items/Index.tsx"
import { SupplierItemsTable } from "@/components/purchasing/suppliers/items/SupplierItemEditForm.tsx"
import { Button } from "@/components/ui/button.tsx"
import { ArrowLeft } from "lucide-react"

const Update = () => {
  const data = useLoaderData<SupplierItemsPageData>()

  return (
    <div className="p-5">
      <div className="mb-3 flex justify-between">
        <Link to=".." relative="path">
          <Button className="cursor-pointer">
            <ArrowLeft />
          </Button>
        </Link>
      </div>
      <div>
        <SupplierItemsTable apiItems={data.pagination?.data ?? []} />
      </div>
    </div>
  )
}

export default Update
