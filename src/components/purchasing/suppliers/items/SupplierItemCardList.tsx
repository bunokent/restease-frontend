import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import type { SupplierItems } from "@/pages/roles/pc/supplier/items/Index.tsx"

export function SupplierItemCardList({
  items,
  onView,
  emptyMessage = "No supplier items found",
}: {
  items: SupplierItems[]
  onView?: (item: SupplierItems) => void
  emptyMessage?: string
  className?: string
}) {
  if (items.length === 0) {
    return (
      <div className="flex h-48 items-center justify-center rounded-lg border border-dashed border-muted-foreground/20 bg-muted/10">
        <p className="text-sm text-muted-foreground">{emptyMessage}</p>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {items.map((itemData) => {
        const { item, pivot, description, id } = itemData

        return (
          <Card
            key={id}
            className="group overflow-hidden border bg-card text-card-foreground transition-all duration-200 hover:-translate-y-1 hover:border-primary/50 hover:shadow-lg"
          >
            <CardHeader className="space-y-2 p-4 pb-0">
              {/* Supplier ID (since we don't have name) + Price */}
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-col">
                  <span className="text-base leading-tight font-semibold">
                    {item.name}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-lg font-bold text-primary">
                    ₱{pivot.price}
                  </span>
                  <span className="ml-1 text-xs text-muted-foreground">
                    / {item.unit}
                  </span>
                </div>
              </div>

              {/* Badges */}
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant={item.type === "consumable" ? "default" : "secondary"}
                  className="capitalize"
                >
                  {item.type}
                </Badge>
                <Badge variant="outline" className="text-xs">
                  Unit: {item.unit}
                </Badge>
              </div>
            </CardHeader>

            <CardContent className="p-4 pt-3">
              <p className="line-clamp-2 text-sm text-muted-foreground">
                {description || "No description"}
              </p>

              {onView && (
                <button
                  onClick={() => onView(itemData)}
                  className="mt-2 text-xs font-medium text-primary transition-colors hover:underline"
                >
                  View details →
                </button>
              )}
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
