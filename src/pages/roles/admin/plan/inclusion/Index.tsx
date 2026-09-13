import { useEffect, useMemo, useState } from "react"
import { Plus, Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { toast } from "sonner"
import { getInclusions, deleteInclusion } from "@/services/inclusion.service"
import type { Inclusion } from "@/types/service-package.types"
import InclusionsGrid from "@/components/plan/inclusions/InclusionsGrid"
import InclusionFormDialog from "@/components/plan/inclusions/InclusionFormDialog"

const InclusionIndex = () => {
  const [inclusions, setInclusions] = useState<Inclusion[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [showFormDialog, setShowFormDialog] = useState(false)
  const [editingInclusion, setEditingInclusion] = useState<Inclusion | null>(
    null
  )

  const fetchInclusions = async () => {
    setLoading(true)
    try {
      const response = await getInclusions()
      if (response?.data?.inclusions) {
        setInclusions(response.data.inclusions)
      }
    } catch (error) {
      console.error("Failed to fetch inclusions:", error)
      toast.error("Failed to load inclusions")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchInclusions()
  }, [])

  const handleDelete = async () => {
    if (!selectedId) return
    try {
      await deleteInclusion(selectedId)
      setShowDeleteDialog(false)
      setSelectedId(null)
      setInclusions((prev) => prev.filter((i) => i.id !== selectedId))
      toast.success("Inclusion deleted")
    } catch (error) {
      console.error("Failed to delete:", error)
      toast.error("Failed to delete inclusion")
    }
  }

  const handleEdit = (id: number) => {
    const target = inclusions.find((i) => i.id === id)
    if (!target) return
    setEditingInclusion(target)
    setShowFormDialog(true)
  }

  const handleDeleteClick = (id: number) => {
    setSelectedId(id)
    setShowDeleteDialog(true)
  }

  const handleCreateClick = () => {
    setEditingInclusion(null)
    setShowFormDialog(true)
  }

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim()
    if (!q) return inclusions
    return inclusions.filter(
      (i) =>
        (i.name ?? "").toLowerCase().includes(q) ||
        (i.description ?? "").toLowerCase().includes(q)
    )
  }, [inclusions, search])

  return (
    <div className="container mx-auto p-6">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Inclusions</h1>
          <p className="text-sm text-muted-foreground">
            Manage the catalog of inclusions available to service packages
          </p>
        </div>
        <Button onClick={handleCreateClick}>
          <Plus className="mr-2 h-4 w-4" />
          New Inclusion
        </Button>
      </div>

      {/* Search */}
      <div className="mb-6">
        <div className="relative">
          <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search inclusions..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      {/* Grid */}
      <InclusionsGrid
        inclusions={filtered}
        loading={loading}
        onEdit={handleEdit}
        onDelete={handleDeleteClick}
        emptyMessage="No inclusions found"
        emptySubmessage={
          search ? "Try adjusting your search" : "Create your first inclusion"
        }
        skeletonCount={6}
      />

      {/* Delete Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Inclusion</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure? This cannot be undone. Any service package using
              this inclusion will lose it.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-red-600 hover:bg-red-700"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Create/Edit Dialog */}
      <InclusionFormDialog
        open={showFormDialog}
        onOpenChange={setShowFormDialog}
        inclusion={editingInclusion}
        onSuccess={() => {
          setShowFormDialog(false)
          setEditingInclusion(null)
          fetchInclusions()
        }}
      />
    </div>
  )
}

export default InclusionIndex
