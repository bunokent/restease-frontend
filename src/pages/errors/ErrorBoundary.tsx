import { isRouteErrorResponse, useRouteError } from "react-router-dom"
import BadRequest from "@/pages/errors/BadRequest.tsx"
import NotFound from "@/pages/errors/NotFound.tsx"

const ErrorBoundary = () => {
  const error = useRouteError()

  console.error("Error in route:", error)

  if (isRouteErrorResponse(error)) {
    if (error.status === 400) return <BadRequest />
    if (error.status === 404) return <NotFound />
  }
}

export default ErrorBoundary
