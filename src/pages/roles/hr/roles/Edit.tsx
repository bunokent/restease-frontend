import {
  Link,
  type LoaderFunctionArgs,
  useLoaderData,
  useParams,
} from "react-router-dom"
import {
  fetchEmployeeRoles,
  fetchRolePermissions,
} from "@/services/hris.service.ts"
import type { AxiosError } from "axios"
import RolesEditForm from "@/components/hris/RolesEditForm.tsx"
import { Button } from "@/components/ui/button.tsx"
import { ArrowLeft } from "lucide-react"
import type {
  Employee,
  Permission,
  Role,
  RolePermission,
} from "@/types/hris.type.ts"

// eslint-disable-next-line react-refresh/only-export-components
export const empRolesEditLoader = async ({ params }: LoaderFunctionArgs) => {
  const id = params.id ?? ""

  try {
    const empRoles = await fetchEmployeeRoles(id)
    const roles = await fetchRolePermissions()

    return { empData: empRoles.data, roles: roles.data }
  } catch (error) {
    const axiosError = error as AxiosError

    if (axiosError.response) {
      const status = axiosError.response.status

      if (status === 400) {
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-expect-error
        throw new Response(axiosError.response?.data.message, { status: 400 })
      }
    }
  }
}

export interface EmpRolesEditLoaderType {
  empData: {
    roles: Role["id"][]
    permissions: Permission["id"][]
    employee: Employee
  }
  roles: RolePermission[]
}

const Edit = () => {
  const data = useLoaderData<EmpRolesEditLoaderType>()
  const params = useParams()

  return (
    <div>
      <div className="px-2 py-5">
        <Link to="/hr/roles">
          <Button className="cursor-pointer">
            <ArrowLeft />
          </Button>
        </Link>
      </div>
      <div className="p-5">
        <RolesEditForm
          empData={data.empData}
          roles={data.roles}
          id={params.id ?? ""}
        />
      </div>
    </div>
  )
}

export default Edit
