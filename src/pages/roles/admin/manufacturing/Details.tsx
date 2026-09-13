import { useLoaderData } from "react-router-dom"
import type { CasketRequest } from "@/types/manufacturing.type"
import JobOrderDetails from "@/components/manufacturing/job_orders/JobOrderDetails"
import { Button } from "@/components/ui/button"
import { useGoBack } from "@/hooks/useGoBack"
import { ArrowLeftIcon } from "lucide-react"

const Details = () => {
  const data = useLoaderData<CasketRequest>()
  const back = useGoBack()

  return (
    <div className="p-5">
      <Button
        size="icon"
        className="mb-5 flex w-fit cursor-pointer gap-2 p-2 hover:border hover:border-border hover:bg-background hover:text-accent-foreground"
        onClick={back}
      >
        <ArrowLeftIcon className="h-5 w-5" />
        Return
      </Button>
      <JobOrderDetails jobOrder={data} />
    </div>
  )
}

export default Details