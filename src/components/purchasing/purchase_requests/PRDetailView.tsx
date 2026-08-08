import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  CalendarIcon,
  PackageIcon,
  ClockIcon,
  ArrowLeftIcon,
  ShoppingCartIcon,
  PhoneIcon,
} from "lucide-react"
import { format } from "date-fns"
import { cn } from "@/lib/utils"
import type { PurchaseRequestDetail } from "@/pages/roles/pc/purchase_requests/Details.tsx"
import { Link } from "react-router-dom"

interface PRDetailViewProps {
  request: PurchaseRequestDetail
  onBack?: () => void
  onConvertToPO?: () => void
  className?: string
}

export function PRDetailView({
  request,
  onBack,
  onConvertToPO,
  className,
}: PRDetailViewProps) {
  const formatDate = (dateString: string) => {
    try {
      return format(new Date(dateString), "MMM d, yyyy")
    } catch {
      return dateString
    }
  }

  const formatDateTime = (dateString: string) => {
    try {
      return format(new Date(dateString), "MMM d, yyyy h:mm a")
    } catch {
      return dateString
    }
  }

  const getStatusVariant = (status: string) => {
    const map: Record<
      string,
      "default" | "secondary" | "destructive" | "outline"
    > = {
      pending: "secondary",
      approved: "default",
      rejected: "destructive",
      completed: "default", // previously "success"
    }
    return map[status.toLowerCase()] || "outline"
  }

  const getItemStatusBadge = (status: string) => {
    const map: Record<
      string,
      "default" | "secondary" | "destructive" | "outline"
    > = {
      pending: "secondary",
      approved: "default",
      rejected: "destructive",
      received: "default", // previously "success"
    }
    return map[status.toLowerCase()] || "outline"
  }

  const totalItems = request.request_items.length
  const totalQuantity = request.request_items.reduce(
    (sum, item) => sum + parseFloat(item.quantity),
    0
  )

  return (
    <div
      className={cn("container mx-auto max-w-6xl space-y-8 py-8", className)}
    >
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-center gap-3">
          <Link to=".." relative="path" className="w-full cursor-pointer">
            <Button
              variant="ghost"
              size="icon"
              onClick={onBack}
              className="h-9 w-9 cursor-pointer"
            >
              <ArrowLeftIcon className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              {request.request_number}
            </h1>
            <p className="text-sm text-muted-foreground">
              Created {formatDateTime(request.created_at)}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge
            variant={getStatusVariant(request.status)}
            className="text-sm capitalize"
          >
            {request.status}
          </Badge>
          {request.status.toLowerCase() === "approved" && (
            <Button variant="default" size="sm" onClick={onConvertToPO}>
              <ShoppingCartIcon className="mr-2 h-4 w-4" />
              Convert to PO
            </Button>
          )}
        </div>
      </div>

      <Separator />

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="rounded-full bg-primary/10 p-2 text-primary">
              <PackageIcon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Items</p>
              <p className="text-2xl font-bold">{totalItems}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="rounded-full bg-primary/10 p-2 text-primary">
              <PackageIcon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total Quantity</p>
              <p className="text-2xl font-bold">{totalQuantity}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="rounded-full bg-primary/10 p-2 text-primary">
              <CalendarIcon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Created</p>
              <p className="text-sm font-medium">
                {formatDate(request.created_at)}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="rounded-full bg-primary/10 p-2 text-primary">
              <ClockIcon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Needed By</p>
              <p className="text-sm font-medium">
                {request.request_items.length > 0
                  ? formatDate(request.request_items[0].needed_at)
                  : "—"}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Employee – clean & compact */}
      <Card>
        <CardHeader>
          <CardTitle>Requested By</CardTitle>
          <CardDescription>Requester details</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <Avatar className="h-12 w-12">
                <AvatarFallback className="bg-primary/10 text-primary">
                  {request.employee.f_name[0]}
                  {request.employee.l_name[0]}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="font-medium">
                  {request.employee.f_name} {request.employee.l_name}
                </p>
                <p className="text-sm text-muted-foreground">
                  {request.emp_role}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <PhoneIcon className="h-4 w-4 text-muted-foreground" />
              <span className="text-muted-foreground">Contact:</span>
              <span className="font-medium">
                {request.employee.contact_number || "—"}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Items Table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Request Items</CardTitle>
            <CardDescription>List of items requested</CardDescription>
          </div>
          <Badge variant="outline">{totalItems} items</Badge>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Item</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead className="text-right">Quantity</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead>Needed By</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {request.request_items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">
                      {item.item_detail?.item?.name}
                      <span className="ml-1 text-xs text-muted-foreground">
                        ({item.item_detail?.item?.unit})
                      </span>
                    </TableCell>
                    <TableCell className="max-w-xs truncate text-muted-foreground">
                      {item.item_detail?.description}
                    </TableCell>
                    <TableCell className="text-right">
                      {item.quantity}
                    </TableCell>
                    <TableCell>{item.reason || "—"}</TableCell>
                    <TableCell>{formatDate(item.needed_at)}</TableCell>
                    <TableCell>
                      <Badge
                        variant={getItemStatusBadge(item.status)}
                        className="capitalize"
                      >
                        {item.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
                {request.request_items.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={6}
                      className="text-center text-muted-foreground"
                    >
                      No items found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
