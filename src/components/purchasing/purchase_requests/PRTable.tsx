import { useState } from "react"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { CalendarIcon, Eye, Inbox, PackageIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import type { PurchaseRequests } from "@/pages/roles/pc/purchase_requests/Index.tsx"
import { Link } from "react-router-dom"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

interface RequestCardListProps {
  requests: PurchaseRequests[]
}

export function PRTable({ requests }: RequestCardListProps) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)

    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    })
  }

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)

      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }

      return next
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
      }

      const next = new Set(prev)
      allIds.forEach((id) => next.add(id))
      return next
    })
  }

  const isAllSelected =
    requests.length > 0 &&
    requests.every((request) => selectedIds.has(request.id))

  if (requests.length <= 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-16 text-center">
        <div className="mb-5 rounded-full bg-muted p-4">
          <Inbox
            className="h-12 w-12 text-muted-foreground"
            strokeWidth={1.5}
          />
        </div>

        <h3 className="mb-2 text-lg font-semibold">
          No Purchase Requests Found
        </h3>

        <p className="text-sm text-muted-foreground">Requests are empty.</p>
      </div>
    )
  }

  return (
    <div className="py-2">
      <div className="flex items-center justify-between">
        {requests.every((request) => request.status === "pending") && (
          <div className="flex items-center gap-2">
            <Checkbox
              id="select-all"
              checked={isAllSelected}
              onCheckedChange={toggleSelectAll}
            />

            <label
              htmlFor="select-all"
              className="cursor-pointer text-sm font-medium"
            >
              Select all
            </label>
          </div>
        )}
      </div>

      {selectedIds.size > 0 && (
        <div className="flex items-center justify-between rounded-lg border bg-muted/50 px-4 py-3">
          <span className="text-sm font-medium">
            {selectedIds.size} request
            {selectedIds.size > 1 ? "s" : ""} selected
          </span>

          <div className="flex items-center gap-2">
            <Link to={`convert-to-po?ids=${Array.from(selectedIds).join(",")}`}>
              <Button size="sm" variant="outline">
                Create PO
                {selectedIds.size > 1 ? "s" : ""}
              </Button>
            </Link>

            <Button
              size="sm"
              variant="ghost"
              onClick={() => setSelectedIds(new Set())}
            >
              Clear
            </Button>
          </div>
        </div>
      )}

      <Card className="overflow-hidden">
        <CardHeader className="border-b px-6">
          <CardTitle className="text-base font-semibold">
            Purchase Requests
          </CardTitle>
          <CardDescription>
            Review purchase requests and select pending requests using the
            checkbox in the Actions column to create a purchase order.
          </CardDescription>
        </CardHeader>

        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead className="w-[25%]">Request Number</TableHead>

                <TableHead className="w-[25%]">Employee Name</TableHead>

                <TableHead className="w-[15%]">Items Requested</TableHead>

                <TableHead className="w-[20%]">Created At</TableHead>

                <TableHead className="w-[15%] text-center">Actions</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {requests.map((request) => {
                const isSelected = selectedIds.has(request.id)

                return (
                  <TableRow
                    key={request.id}
                    className={cn(
                      "transition-colors",
                      isSelected && "bg-muted/50"
                    )}
                  >
                    <TableCell>
                      <span className="font-medium">
                        {request.request_number}
                      </span>
                    </TableCell>

                    <TableCell>
                      <span className="text-sm">
                        {request.employee?.f_name} {request.employee?.l_name}
                      </span>
                    </TableCell>

                    <TableCell>
                      <div className="flex items-center gap-2">
                        <PackageIcon className="h-4 w-4 text-muted-foreground" />

                        <span className="text-sm">
                          {request.total_request_items ?? 0}{" "}
                          {request.total_request_items === 1 ? "item" : "items"}
                        </span>
                      </div>
                    </TableCell>

                    <TableCell>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <CalendarIcon className="h-4 w-4" />
                        {formatDate(request.created_at)}
                      </div>
                    </TableCell>

                    <TableCell>
                      <div className="flex items-center justify-start gap-5">
                        <Link to={request.id}>
                          <Button size="sm" className="flex cursor-pointer">
                            <Eye />
                            View
                          </Button>
                        </Link>
                        {request.status === "pending" && (
                          <Checkbox
                            checked={isSelected}
                            className="h-5 w-5 cursor-pointer"
                            onCheckedChange={() => toggleSelect(request.id)}
                            aria-label={`Select ${request.request_number}`}
                          />
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
