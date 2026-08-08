import { useLoaderData } from "react-router-dom"
import RolesTable from "@/components/hris/RolesTable.tsx"
import { useState } from "react"
import RoleDialog from "@/components/hris/RoleDialog.tsx"
import { fetchEmployeesRoles } from "@/services/hris.service.ts"
import type { AxiosError } from "axios"
import type { Employee } from "@/types/hris.type.ts"

// eslint-disable-next-line react-refresh/only-export-components
export const employeesRolesLoader = async () => {
  try {
    const response = await fetchEmployeesRoles()

    return response.data
  } catch (error) {
    const axiosError = error as AxiosError

    console.error(axiosError)
  }
}

const Index = () => {
  const data = useLoaderData<Employee[]>()
  const [selectedData, setSelectedData] = useState<Employee | null>(null)
  const [open, setOpen] = useState<boolean>(false)

  return (
    <div className="mt-5 p-5">
      {data ? (
        <RolesTable
          employees={data}
          setSelectedEmployee={setSelectedData}
          setOpen={setOpen}
        />
      ) : (
        <div className="flex items-center justify-center">No Data</div>
      )}

      {selectedData && (
        <RoleDialog employee={selectedData} setOpen={setOpen} open={open} />
      )}
    </div>
  )
}

export default Index
