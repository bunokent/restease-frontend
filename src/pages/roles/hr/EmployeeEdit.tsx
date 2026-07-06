import { Link, useLoaderData, useParams, } from "react-router-dom"
import { Button } from "@/components/ui/button.tsx"
import { ArrowLeft } from "lucide-react"
import type { EmployeeInfo } from "@/types/hris.type.ts"
import EmployeeEditForm from "@/components/hris/EmployeeEditForm.tsx"

const EmployeeEdit = () => {
  const data = useLoaderData<EmployeeInfo>();
  const params = useParams();


  return (
    <div>
      <div className="px-2 py-5">
        <Link to="/hr/employees">
          <Button className="cursor-pointer">
            <ArrowLeft />
          </Button>
        </Link>
      </div>
      <EmployeeEditForm id={params.id ?? ""} empData={data}/>
    </div>
  )
}

export default EmployeeEdit;