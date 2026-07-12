import EmployeeCreateForm from "@/components/hris/EmployeeCreateForm.tsx"
import { Link, useLoaderData } from "react-router-dom"
import { Button } from "@/components/ui/button.tsx"
import { ArrowLeft } from "lucide-react"
import { fetchRolePermissions } from "@/services/hris.service.ts"
import type { AxiosError } from "axios"
import type { RolePermission } from "@/types/hris.type.ts"

// eslint-disable-next-line react-refresh/only-export-components
export const rolePermissionsLoader = async () => {
  try {
    const response = await fetchRolePermissions()

    return response.data
  } catch (errors) {
    const axiosError = errors as AxiosError
    console.error(axiosError)
  }
}

const Create = () => {
  const data = useLoaderData<RolePermission[]>()
  return (
    <div>
      <div className="px-2 py-5">
        <Link to="/hr/employees">
          <Button className="cursor-pointer">
            <ArrowLeft />
          </Button>
        </Link>
      </div>
      <EmployeeCreateForm rolePermissions={data} />
    </div>
  )
}

export default Create
