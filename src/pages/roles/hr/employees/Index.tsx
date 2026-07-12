import { Button } from "@/components/ui/button.tsx"
import { Link, useLoaderData } from "react-router-dom"
import type { EmployeeUser } from "@/types/hris.type.ts"
import EmployeesTable from "@/components/hris/EmployeesTable.tsx"
import { fetchEmployees } from "@/services/hris.service.ts"
import type { AxiosError } from "axios"

// eslint-disable-next-line react-refresh/only-export-components
export const empIndexLoader = async () => {
  try {
    const response = await fetchEmployees()

    return response.data
  } catch (error) {
    const axiosError = error as AxiosError

    console.error(axiosError)
  }
}

const Index = () => {
  const employees = useLoaderData<EmployeeUser[]>()

  return (
    <div className="p-5">
      <div className="mb-3 flex justify-end">
        <Link to="create">
          <Button className="cursor-pointer">Add Employee</Button>
        </Link>
      </div>
      {employees ? (
        <EmployeesTable employees={employees} />
      ) : (
        <div className="flex items-center justify-center">No Data</div>
      )}
    </div>
  )
}

export default Index
