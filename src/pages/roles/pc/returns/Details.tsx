import {
  useLoaderData,
  useNavigate,
  type LoaderFunctionArgs,
} from "react-router-dom"
import { ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import { fetchReturnSlip } from "@/services/purchasing.service"
import type { ReturnSlip } from "@/types/purchasing.type"
import { ReturnSlipDetails } from "@/components/purchasing/returns/ReturnSlipDetails"

// eslint-disable-next-line react-refresh/only-export-components
export const returnSlipDetailsLoader = async ({
  params,
}: LoaderFunctionArgs) => {
  try {
    const response = await fetchReturnSlip(params.id ?? "")
    return response.data as ReturnSlip
  } catch (error) {
    console.error(error)
  }
}

const Details = () => {
  const slip = useLoaderData<ReturnSlip>()
  const navigate = useNavigate()

  return (
    <div className="container mx-auto max-w-6xl px-5 py-8">
      <Button className="mb-4" onClick={() => navigate(-1)}>
        <ArrowLeft className="mr-2 h-4 w-4" />
        Back
      </Button>

      <ReturnSlipDetails returnSlip={slip} />
    </div>
  )
}

export default Details
