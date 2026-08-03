import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { CalendarIcon, PackageIcon, UserIcon, Inbox } from "lucide-react"
import type { PurchaseRequests } from "@/pages/roles/pc/purchase_requests/Index.tsx"
import { Link } from "react-router-dom"

interface RequestCardListProps {
  requests: PurchaseRequests[]
}

export function PRCardList({ requests }: RequestCardListProps) {
  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    })
  }

  const getStatusVariant = (status: string) => {
    switch (status.toLowerCase()) {
      case "pending":
        return "secondary"
      case "approved":
        return "default"
      case "rejected":
        return "destructive"
      case "completed":
        return "default"
      default:
        return "outline"
    }
  }

  if (requests.length <= 0)
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-200 bg-gray-50/50 px-6 py-16 text-center dark:border-gray-700 dark:bg-gray-800/30">
        <div className="mb-5 rounded-full bg-blue-50 p-4 dark:bg-blue-900/20">
          <Inbox
            className="h-12 w-12 text-blue-500 dark:text-blue-400"
            strokeWidth={1.5}
          />
        </div>
        <h3 className="mb-2 text-lg font-semibold text-gray-900 dark:text-white">
          No Purchase Requests Found
        </h3>
        <p className="mb-6 text-sm text-gray-500 dark:text-gray-400">
          Requests are empty.
        </p>
      </div>
    )

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">
            Purchase Requests
          </h2>
          <p className="text-muted-foreground">
            {requests.length} request{requests.length !== 1 ? "s" : ""} found
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {requests.map((request) => (
          <Card
            key={request.id}
            className="transition-shadow hover:shadow-lg hover:shadow-primary/5"
          >
            <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
              <CardTitle className="text-base leading-none font-semibold">
                {request.request_number}
              </CardTitle>
              <Badge variant={getStatusVariant(request.status)}>
                {request.status}
              </Badge>
            </CardHeader>

            <CardContent className="space-y-2">
              <div className="flex items-center text-sm text-muted-foreground">
                <UserIcon className="mr-2 h-4 w-4" />
                <span>Employee ID: {request.employee_id}</span>
              </div>
              <div className="flex items-center text-sm text-muted-foreground">
                <PackageIcon className="mr-2 h-4 w-4" />
                <span>
                  {request.request_items_count} item
                  {request.request_items_count !== 1 ? "s" : ""}
                </span>
              </div>
              <div className="flex items-center text-sm text-muted-foreground">
                <CalendarIcon className="mr-2 h-4 w-4" />
                <span>Created {formatDate(request.created_at)}</span>
              </div>
              <div className="text-xs text-muted-foreground/70">
                Role: {request.emp_role}
              </div>
            </CardContent>

            <CardFooter className="pt-2">
              <Link to={request.id} className="w-full">
                <Button variant="outline" className="w-full cursor-pointer">
                  View Details
                </Button>
              </Link>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  )
}
