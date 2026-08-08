import { useState } from "react"
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { CalendarIcon, PackageIcon, UserIcon, Inbox } from "lucide-react"
import { cn } from "@/lib/utils"
import type { PurchaseRequests } from "@/pages/roles/pc/purchase_requests/Index.tsx"
import { Link } from "react-router-dom"

interface RequestCardListProps {
  requests: PurchaseRequests[]
}

export function PRCardList({ requests }: RequestCardListProps) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())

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

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const previousIds = new Set(prev)
      if (previousIds.has(id)) previousIds.delete(id)
      else previousIds.add(id)
      return previousIds
    })
  }

  const toggleSelectAll = () => {
    setSelectedIds((prev) => {
      const allIds = requests.map((r) => r.id)
      const allSelected = allIds.every((id) => prev.has(id))

      if (allSelected) {
        const next = new Set(prev)
        allIds.forEach((id) => next.delete(id))
        return next
      } else {
        const next = new Set(prev)
        allIds.forEach((id) => next.add(id))
        return next
      }
    })
  }

  const isAllSelected =
    requests.length > 0 && requests.every((r) => selectedIds.has(r.id))

  if (requests.length <= 0) {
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
  }

  return (
    <div className="space-y-6">
      {/* Header with selection info and select-all */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-muted-foreground">
            {requests.length} request{requests.length !== 1 ? "s" : ""} found
            {selectedIds.size > 0 && (
              <span className="ml-2 text-primary">
                • {selectedIds.size} selected
              </span>
            )}
          </p>
        </div>
        {requests.length > 0 && (
          <div className="flex items-center gap-2">
            <Checkbox
              id="select-all"
              checked={isAllSelected}
              onCheckedChange={toggleSelectAll}
              className="h-4 w-4"
            />
            <label
              htmlFor="select-all"
              className="text-sm leading-none font-medium text-foreground peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
            >
              Select All
            </label>
          </div>
        )}
      </div>

      {selectedIds.size > 0 && (
        <div className="flex items-center gap-4 rounded-lg border bg-muted/50 px-4 py-3 text-sm">
          <span className="font-medium text-foreground">
            {selectedIds.size} request{selectedIds.size > 1 ? "s" : ""} selected
          </span>
          <Link to={`convert-to-po?ids=${Array.from(selectedIds).join(",")}`}>
            <Button size="sm" variant="outline" className="cursor-pointer">
              Create PO(s)
            </Button>
          </Link>
          <Button size="sm" variant="destructive">
            Reject
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setSelectedIds(new Set())}
          >
            Clear
          </Button>
        </div>
      )}

      {/* Cards Grid */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {requests.map((request) => {
          const isSelected = selectedIds.has(request.id)

          return (
            <Card
              key={request.id}
              className={cn(
                "relative transition-all hover:shadow-lg hover:shadow-primary/5",
                isSelected && "ring-2 ring-primary ring-offset-2"
              )}
            >
              {/* Checkbox in top-right corner */}
              <div className="absolute top-3 right-3 z-10">
                <Checkbox
                  checked={isSelected}
                  onCheckedChange={() => toggleSelect(request.id)}
                  className="h-4 w-4"
                  onClick={(e) => e.stopPropagation()}
                />
              </div>

              <CardHeader className="flex flex-row items-start justify-between space-y-0 pr-10 pb-2">
                <CardTitle className="text-base leading-none font-semibold text-foreground">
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
                  <Button
                    variant="outline"
                    className="w-full cursor-pointer"
                    onClick={(e) => e.stopPropagation()}
                  >
                    View Details
                  </Button>
                </Link>
              </CardFooter>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
