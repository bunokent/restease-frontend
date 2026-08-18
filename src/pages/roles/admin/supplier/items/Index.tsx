import { Button } from "@/components/ui/button.tsx"
import { Link, useLoaderData } from "react-router-dom"
import { ArrowLeft, Edit3, Plus } from "lucide-react"
import { SupplierItemCardList } from "@/components/purchasing/suppliers/items/SupplierItemCardList.tsx"

const Index = () => {
  const data = useLoaderData()

  return (
    <div className="p-5">
      <div className="mb-3 flex justify-between">
        <Link to="../.." relative="path">
          <Button className="cursor-pointer">
            <ArrowLeft />
          </Button>
        </Link>
        <div className="flex gap-4">
          <Link to="create">
            <Button className="cursor-pointer">
              <Plus className="h-4 w-4" />
              Add Items
            </Button>
          </Link>
          <Link to="update">
            <Button className="cursor-pointer bg-orange-800">
              <Edit3 className="h-4 w-4" />
              Update Items
            </Button>
          </Link>
        </div>
      </div>
      <div>
        <SupplierItemCardList apiItems={data} />
      </div>
    </div>
  )
}

export default Index
