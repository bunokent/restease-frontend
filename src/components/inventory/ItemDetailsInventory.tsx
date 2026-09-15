import React from "react"
import { Link } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Package,
  History,
  ShoppingCart,
  FileText,
  RefreshCw,
  ArrowUp,
  ArrowDown,
  Link2,
  Pencil,
  Edit,
} from "lucide-react"
import type { ItemDetail } from "@/types/purchasing.type.ts"
import { format } from "date-fns"
import { useAuth } from "@/contexts/AuthContext"
import { AdjustItemInventoryDialog } from "./AdjustItemInventoryDialog"
import UpdateItemInventory from "./items/UpdateItemInventory"

interface ItemDetailsInventoryProps {
  item: ItemDetail | null
  setItem: React.Dispatch<React.SetStateAction<ItemDetail | null>>
  setOpenAdjust: React.Dispatch<React.SetStateAction<boolean>>
  setOpenUpdate: React.Dispatch<React.SetStateAction<boolean>>
  openUpdate: boolean
  openAdjust: boolean
}

export function ItemDetailsInventory({
  item,
  setItem,
  setOpenUpdate,
  openUpdate,
  openAdjust,
  setOpenAdjust,
}: ItemDetailsInventoryProps) {
  const logs = item?.item_inventory_logs || []
  const { user } = useAuth()

  const filteredLogs = logs.filter((log) => {
    const type = log.type?.toLowerCase()
    return type === "adjustment" || type === "purchase" || type === "request"
  })

  const sortedLogs = [...filteredLogs].sort(
    (a, b) =>
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  )

  const getTypeBadgeVariant = (type: string) => {
    switch (type?.toLowerCase()) {
      case "purchase":
        return "default"
      case "adjustment":
        return "secondary"
      case "request":
        return "destructive"
      default:
        return "outline"
    }
  }

  const getTypeIcon = (type: string) => {
    switch (type?.toLowerCase()) {
      case "purchase":
        return <ShoppingCart className="h-4 w-4" />
      case "adjustment":
        return <RefreshCw className="h-4 w-4" />
      case "request":
        return <FileText className="h-4 w-4" />
      default:
        return <History className="h-4 w-4" />
    }
  }

  const getTypeLabel = (type: string) => {
    switch (type?.toLowerCase()) {
      case "purchase":
        return "Purchase Order"
      case "adjustment":
        return "Stock Adjustment"
      case "request":
        return "Request"
      default:
        return type || "N/A"
    }
  }

  const getChangeColor = (change: number) => {
    if (change > 0) return "text-green-600"
    if (change < 0) return "text-red-600"
    return "text-muted-foreground"
  }

  const getChangeIcon = (change: number) => {
    if (change > 0) return <ArrowUp className="h-4 w-4" />
    if (change < 0) return <ArrowDown className="h-4 w-4" />
    return null
  }

  const formatDate = (date: string) => {
    try {
      return format(new Date(date), "MMM d, yyyy h:mm a")
    } catch {
      return date
    }
  }

  const totalPurchases = sortedLogs
    .filter((log) => log.type?.toLowerCase() === "purchase")
    .reduce((sum, log) => sum + Number(log.quantity_change), 0)

  const totalAdjustments = sortedLogs
    .filter((log) => log.type?.toLowerCase() === "adjustment")
    .reduce((sum, log) => sum + Number(log.quantity_change), 0)

  const totalRequests = sortedLogs
    .filter((log) => log.type?.toLowerCase() === "request")
    .reduce((sum, log) => sum + Number(log.quantity_change), 0)

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-7xl">
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight">
                Inventory Details
              </h1>
              <p className="text-sm text-muted-foreground">
                View inventory information and transaction history
              </p>
            </div>
          </div>
          <Badge variant="outline" className="capitalize">
            {item?.item?.type || "N/A"}
          </Badge>
        </div>

        {/* Item Info Card */}
        <Card className="mb-6">
          <CardHeader className="flex justify-between pb-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Package className="h-5 w-5 text-primary" />
                Item Information
              </CardTitle>
              <CardDescription>
                Current stock details for this variant
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                className="cursor-pointer border-orange-500 bg-orange-50 text-orange-600 hover:bg-orange-100 hover:text-orange-700 dark:bg-orange-950/30 dark:text-orange-400 dark:hover:bg-orange-950/50"
                onClick={() => setOpenUpdate(true)}
              >
                <Edit className="mr-1 h-4 w-4" />
                Update Item
              </Button>
              <Button
                className="cursor-pointer"
                onClick={() => setOpenAdjust(true)}
              >
                <Pencil className="mr-1 h-4 w-4" />
                Adjust Item
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
              <div className="lg:col-span-1">
                <p className="text-sm font-medium text-muted-foreground">
                  Item Name
                </p>
                <p className="text-lg font-semibold">
                  {item?.item?.name || "N/A"}
                </p>
              </div>

              <div className="sm:col-span-2 lg:col-span-2">
                <p className="text-sm font-medium text-muted-foreground">
                  Description
                </p>
                <p className="text-sm break-words text-foreground/90">
                  {item?.description || "N/A"}
                </p>
              </div>

              <div className="lg:col-span-1">
                <p className="text-sm font-medium text-muted-foreground">
                  Unit
                </p>
                <p className="text-lg font-semibold">
                  {item?.item?.unit || "N/A"}
                </p>
              </div>

              <div className="lg:col-span-1">
                <p className="text-sm font-medium text-muted-foreground">
                  Current Stock
                </p>
                <p className="text-2xl font-bold text-primary">{item?.stock}</p>
              </div>

              <div className="lg:col-span-1">
                <p className="text-sm font-medium text-muted-foreground">
                  Reorder Point (ROP)
                </p>
                <p className="text-2xl font-bold text-amber-600">
                  {item?.rop ?? 0}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Stats Cards */}
        <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">
                    Total Transactions
                  </p>
                  <p className="text-2xl font-bold">{sortedLogs.length}</p>
                </div>
                <History className="h-8 w-8 text-muted-foreground/30" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">
                    Total Purchases
                  </p>
                  <p className="text-2xl font-bold text-green-600">
                    +{totalPurchases.toFixed(2)}
                  </p>
                </div>
                <ShoppingCart className="h-8 w-8 text-muted-foreground/30" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">
                    Total Adjustments
                  </p>
                  <p className="text-2xl font-bold text-blue-600">
                    {totalAdjustments >= 0 ? "+" : ""}
                    {totalAdjustments.toFixed(2)}
                  </p>
                </div>
                <RefreshCw className="h-8 w-8 text-muted-foreground/30" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">
                    Total Requests
                  </p>
                  <p className="text-2xl font-bold text-yellow-600">
                    {totalRequests >= 0 ? "+" : ""}
                    {totalRequests.toFixed(2)}
                  </p>
                </div>
                <FileText className="h-8 w-8 text-muted-foreground/30" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Transaction History Table */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <History className="h-5 w-5 text-primary" />
                  Transaction History
                </CardTitle>
                <CardDescription>
                  Inventory adjustments including purchases, requests, and
                  manual adjustments
                </CardDescription>
              </div>
              <Badge variant="secondary">{sortedLogs.length} records</Badge>
            </div>
          </CardHeader>
          <CardContent>
            {sortedLogs.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-12 text-center text-muted-foreground">
                <History className="h-12 w-12 opacity-30" />
                <p className="text-lg font-medium">No transactions found</p>
                <p className="text-sm">
                  This variant hasn't had any inventory adjustments yet.
                </p>
              </div>
            ) : (
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/30">
                      <TableHead className="w-[200px]">Date</TableHead>
                      <TableHead className="w-[150px]">Type</TableHead>
                      <TableHead className="w-[200px]">
                        Quantity Change
                      </TableHead>
                      <TableHead>Reference</TableHead>
                      <TableHead>Note</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sortedLogs.map((log) => {
                      const change = Number(log.quantity_change)
                      const isPositive = change > 0
                      const type = log.type?.toLowerCase() || ""

                      return (
                        <TableRow key={log.id} className="hover:bg-muted/30">
                          <TableCell className="text-sm whitespace-nowrap">
                            {formatDate(log.created_at)}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              {getTypeIcon(log.type)}
                              <Badge
                                variant={getTypeBadgeVariant(log.type)}
                                className="capitalize"
                              >
                                {getTypeLabel(log.type)}
                              </Badge>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="gap-1.5">
                              <span
                                className={`flex gap-1 font-medium ${getChangeColor(change)}`}
                              >
                                {getChangeIcon(change)}
                                {isPositive ? "+" : ""}
                                {change}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            {type === "purchase" && log.purchase_order_id && (
                              <Link
                                to={`/${user?.active_role === "property_custodian" ? "pc" : user?.active_role}/purchase-orders/${log.purchase_order_id}`}
                                className="cursor-pointer hover:underline"
                              >
                                <div className="flex items-center gap-1 text-sm">
                                  <Link2 className="h-3.5 w-3.5 text-muted-foreground" />
                                  <span className="font-mono text-xs">
                                    {log.purchase_order.po_number}
                                  </span>
                                </div>
                              </Link>
                            )}
                            {type === "request" && log.request_id && (
                              <div className="flex items-center gap-1 text-sm">
                                <Link2 className="h-3.5 w-3.5 text-muted-foreground" />
                                <span className="font-mono text-xs">
                                  {log.request.request_number}
                                </span>
                              </div>
                            )}
                            {type === "adjustment" && (
                              <span className="text-sm text-muted-foreground">
                                —
                              </span>
                            )}
                            {type !== "purchase" &&
                              type !== "request" &&
                              type !== "adjustment" && (
                                <span className="text-sm text-muted-foreground">
                                  —
                                </span>
                              )}
                          </TableCell>
                          <TableCell>
                            {log.note ? (
                              <span className="text-sm text-muted-foreground">
                                {log.note}
                              </span>
                            ) : (
                              <span className="text-sm text-muted-foreground/50">
                                No note
                              </span>
                            )}
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        <AdjustItemInventoryDialog
          currentItem={item}
          setCurrentItem={setItem}
          open={openAdjust}
          setOpen={setOpenAdjust}
          page="details"
        />

        <UpdateItemInventory
          item={item}
          setItem={setItem}
          open={openUpdate}
          setOpen={setOpenUpdate}
          page="details"
        />
      </div>
    </div>
  )
}
