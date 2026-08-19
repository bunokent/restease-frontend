import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { format } from "date-fns"
import { Eye, Pencil } from "lucide-react"
import type { Item } from "@/types/purchasing.type.ts"

interface InventoryCardListProps {
  items: Item[]
  onView?: (item: Item) => void // callback when View is clicked
  onUpdate?: (item: Item) => void // callback when Update is clicked
}

export function InventoryCardList({
  items,
  onView,
  onUpdate,
}: InventoryCardListProps) {
  if (!items || items.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center p-6">
        <p className="text-muted-foreground">No inventory items found.</p>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 gap-6 p-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {items.map((item) => (
        <Card
          key={item.id}
          className="flex flex-col overflow-hidden transition-all duration-200 hover:-translate-y-1 hover:shadow-lg"
        >
          <CardHeader className="pb-3">
            <div className="flex items-start justify-between">
              <div>
                <CardTitle className="text-xl font-semibold tracking-tight">
                  {item.name}
                </CardTitle>
                <CardDescription className="mt-1 flex items-center gap-2">
                  <span>Unit: {item.unit}</span>
                  <span className="text-muted-foreground/40">•</span>
                  <span>
                    Added {format(new Date(item.created_at), "MMM d, yyyy")}
                  </span>
                </CardDescription>
              </div>
              <Badge
                variant={item.type === "fixed" ? "default" : "secondary"}
                className="px-3 py-1 text-xs font-medium capitalize"
              >
                {item.type}
              </Badge>
            </div>
          </CardHeader>

          <CardContent className="flex-1 space-y-3">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span className="font-medium text-foreground">Variants:</span>
              <span>{item?.item_details?.length}</span>
            </div>

            <Separator />

            <div className="max-h-40 scrollbar-thin space-y-1.5 overflow-y-auto pr-1">
              {item?.item_details?.map((detail) => (
                <div
                  key={detail.id}
                  className="flex items-start justify-between gap-4 border-b border-muted/30 py-1.5 text-sm last:border-0"
                >
                  <span className="line-clamp-1 text-foreground/90">
                    {detail.description}
                  </span>
                  <span className="rounded-full bg-muted/50 px-2 py-0.5 text-xs whitespace-nowrap text-muted-foreground">
                    Stock: {Number(detail.stock).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>

          <CardFooter className="flex justify-end gap-2 border-t bg-muted/20 px-6 py-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onView?.(item)}
              className="gap-1.5"
            >
              <Eye className="h-3.5 w-3.5" />
              View
            </Button>
            <Button
              size="sm"
              onClick={() => onUpdate?.(item)}
              className="gap-1.5"
            >
              <Pencil className="h-3.5 w-3.5" />
              Update
            </Button>
          </CardFooter>
        </Card>
      ))}
    </div>
  )
}
