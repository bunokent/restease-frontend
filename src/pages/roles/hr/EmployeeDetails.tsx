import type { EmployeeInfo  } from "@/types/hris.type.ts"
import {
  ArchiveX,
  ArrowLeft,

} from "lucide-react"
import { Button } from "@/components/ui/button.tsx"
import { Link, useLoaderData } from "react-router-dom"
import EmployeeProfile from "@/components/hris/EmployeeProfile.tsx"


const EmployeeDetails = () => {
  const employee = useLoaderData<EmployeeInfo>();

  return (
    <div>
      <div className="px-2 py-5">
        <Link to="/hr/employees">
          <Button className="cursor-pointer">
            <ArrowLeft />
          </Button>
        </Link>
      </div>
      {employee ? (
        <EmployeeProfile employee={employee}/>
      ) : (
        <div className="mt-55 flex min-h-screen flex-col items-center">
          <ArchiveX className="size-8" />
          <p className="mt-5 text-2xl font-bold">Employee not found</p>
        </div>
      )}
    </div>
  )
}

export default EmployeeDetails