import { Edit, Trash2, Package } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import type { Inclusion } from "@/types/inclusion.types"

interface InclusionsGridProps {
  inclusions: Inclusion[]
  loading?: boolean
  onEdit?: (id: number) => void
  onDelete?: (id: number) => void
  emptyMessage?: string
  emptySubmessage?: string
  skeletonCount?: number
}

const InclusionsGrid: React.FC<InclusionsGridProps> = ({
  inclusions,
  loading = false,
  onEdit,
  onDelete,
  emptyMessage = "No inclusions",
  emptySubmessage = "Create your first inclusion",
  skeletonCount = 6,
}) => {
  if (loading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: skeletonCount }).map((_, i) => (
          <Card key={i}>
            <CardHeader>
              <Skeleton className="h-6 w-3/4" />
              <Skeleton className="h-4 w-full" />
            </CardHeader>
          </Card>
        ))}
      </div>
    )
  }

  if (inclusions.length === 0) {
    return (
      <Card className="py-12 text-center">
        <CardContent>
          <Package className="mx-auto h-12 w-12 text-muted-foreground" />
          <h3 className="mt-4 text-lg font-semibold">{emptyMessage}</h3>
          <p className="text-sm text-muted-foreground">{emptySubmessage}</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {inclusions.map((inclusion) => (
        <Card key={inclusion.id}>
          <CardHeader>
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <CardTitle className="line-clamp-1">{inclusion.name}</CardTitle>
                <CardDescription className="mt-1 line-clamp-2">
                  {inclusion.description}
                </CardDescription>
              </div>
              <div className="flex gap-0.5">
                {onEdit && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => onEdit(inclusion.id)}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                )}
                {onDelete && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                    onClick={() => onDelete(inclusion.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
          </CardHeader>
        </Card>
      ))}
    </div>
  )
}

export default InclusionsGrid
