import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table.tsx"
import { Button } from "@/components/ui/button.tsx"
import { Edit, EyeIcon } from "lucide-react"
import type { Supplier } from "@/types/purchasing.type.ts"
import * as React from "react"

interface Props {
  suppliers: Supplier[]
  setOpenView: React.Dispatch<React.SetStateAction<boolean>>
  setOpenUpdate: React.Dispatch<React.SetStateAction<boolean>>
  setCurrentSupplier: React.Dispatch<React.SetStateAction<Supplier | null>>
}

const SuppliersTable = ({
  suppliers,
  setOpenView,
  setOpenUpdate,
  setCurrentSupplier,
}: Props) => {
  return (
    <>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Address</TableHead>
            <TableHead>Contact Number</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {suppliers.map((supplier) => (
            <TableRow key={supplier.id}>
              <TableCell>{supplier.name}</TableCell>
              <TableCell>{supplier.email}</TableCell>
              <TableCell>{supplier.address}</TableCell>
              <TableCell>{supplier.contact_number}</TableCell>
              <TableCell className="flex justify-end gap-2 text-right">
                <Button
                  variant="ghost"
                  className="h-8 w-8 cursor-pointer rounded-md text-green-600 transition-colors hover:bg-accent hover:text-green-500"
                  onClick={() => {
                    setCurrentSupplier(supplier)
                    setOpenView(true)
                  }}
                >
                  <EyeIcon />
                </Button>
                <Button
                  variant="ghost"
                  className="h-8 w-8 cursor-pointer rounded-md text-orange-600 transition-colors hover:bg-accent hover:text-orange-500"
                  onClick={() => {
                    setCurrentSupplier(supplier)
                    setOpenUpdate(true)
                  }}
                >
                  <Edit />
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </>
  )
}

export default SuppliersTable
