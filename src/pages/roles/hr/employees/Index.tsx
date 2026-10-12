import { Button } from "@/components/ui/button.tsx"
import { useLoaderData } from "react-router-dom"
import EmployeesTable from "@/components/hris/EmployeesTable.tsx"
import { fetchEmployees } from "@/services/hris.service.ts"
import type { AxiosError } from "axios"
import type { Employee } from "@/types/hris.type.ts"
import { useState } from "react"
import EmployeeCreateFormDialog from "@/components/hris/EmployeeCreateFormDialog"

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
  const employees = useLoaderData<Employee[]>()
  const [openCreate, setOpenCreate] = useState<boolean>(false)

  return (
    <div className="p-5">
      <div className="mb-3 flex justify-end">
        <Button className="cursor-pointer" onClick={() => setOpenCreate(true)}>
          Add Employee
        </Button>
      </div>
      {employees ? (
        <EmployeesTable employees={employees} />
      ) : (
        <div className="flex items-center justify-center">No Data</div>
      )}

      <EmployeeCreateFormDialog open={openCreate} setOpen={setOpenCreate} />
    </div>
  )
}

export default Index
