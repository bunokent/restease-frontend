import type { Employee } from "@/types/hris.type.ts"
import { ArchiveX, ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button.tsx"
import { Link, type LoaderFunctionArgs, useLoaderData } from "react-router-dom"
import EmployeeProfile from "@/components/hris/EmployeeProfile.tsx"
import { fetchEmployee } from "@/services/hris.service.ts"
import type { AxiosError } from "axios"
import { useGoBack } from "@/hooks/useGoBack"

// eslint-disable-next-line react-refresh/only-export-components
export const empDetailsLoader = async ({ params }: LoaderFunctionArgs) => {
  const id = params.id ?? ""

  try {
    const response = await fetchEmployee(id)

    return response.data
  } catch (error) {
    const axiosError = error as AxiosError

    console.error(axiosError)
  }
}

const Details = () => {
  const employee = useLoaderData<Employee>()
  const back = useGoBack()

  return (
    <div>
      <div className="px-2 py-5">
        <Button className="cursor-pointer" onClick={back}>
          <ArrowLeft />
        </Button>
      </div>
      {employee ? (
        <EmployeeProfile employee={employee} />
      ) : (
        <div className="mt-55 flex min-h-screen flex-col items-center">
          <ArchiveX className="size-8" />
          <p className="mt-5 text-2xl font-bold">Employee not found</p>
        </div>
      )}
    </div>
  )
}

export default Details
