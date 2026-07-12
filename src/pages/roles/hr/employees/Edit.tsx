import {
  Link,
  type LoaderFunctionArgs,
  useLoaderData,
  useParams,
} from "react-router-dom"
import { Button } from "@/components/ui/button.tsx"
import { ArrowLeft } from "lucide-react"
import type { EmployeeUser } from "@/types/hris.type.ts"
import EmployeeEditForm from "@/components/hris/EmployeeEditForm.tsx"
import { fetchEmployee } from "@/services/hris.service.ts"
import type { AxiosError } from "axios"

// eslint-disable-next-line react-refresh/only-export-components
export const empEditLoader = async ({ params }: LoaderFunctionArgs) => {
  const id = params.id ?? ""

  try {
    const response = await fetchEmployee(id)

    return response.data
  } catch (error) {
    const axiosError = error as AxiosError

    if (axiosError.response) {
      const status = axiosError.response.status

      const message =
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-expect-error
        axiosError.response.data?.message ?? "Something went wrong"

      if (status === 400) throw new Response(message, { status: 400 })
    }
  }
}
const Edit = () => {
  const data = useLoaderData<EmployeeUser>()
  const params = useParams()

  return (
    <div>
      <div className="px-2 py-5">
        <Link to="/hr/employees">
          <Button className="cursor-pointer">
            <ArrowLeft />
          </Button>
        </Link>
      </div>
      <EmployeeEditForm id={params.id ?? ""} empData={data} />
    </div>
  )
}

export default Edit
