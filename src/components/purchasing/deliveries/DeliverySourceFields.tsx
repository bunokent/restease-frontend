import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select"
import { FieldError } from "@/components/hris/EmployeeFormFields.tsx"
import { Building2, Truck, UserIcon } from "lucide-react"
import type { DeliverySource } from "@/types/purchasing.type"
import type { RiderOption } from "@/types/transport.type"

interface DeliverySourceFieldsProps {
  idPrefix: string
  deliverySource: DeliverySource
  onDeliverySourceChange: (value: DeliverySource) => void
  deliveryNumber: string
  onDeliveryNumberChange: (value: string) => void
  deliveryPerson: string
  onDeliveryPersonChange: (value: string) => void
  employeeId: string
  onEmployeeIdChange: (value: string) => void
  riders: RiderOption[]
  errors?: Record<string, string[]> | null
}

const sourceLabel = (value: DeliverySource) =>
  value === "in_house" ? "In-House" : "Supplier"

export function DeliverySourceFields({
  idPrefix,
  deliverySource,
  onDeliverySourceChange,
  deliveryNumber,
  onDeliveryNumberChange,
  deliveryPerson,
  onDeliveryPersonChange,
  employeeId,
  onEmployeeIdChange,
  riders,
  errors,
}: DeliverySourceFieldsProps) {
  const isInHouse = deliverySource === "in_house"
  const selectedRider = riders.find((rider) => rider.id === employeeId)

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <div className="space-y-2" data-field="delivery_source">
        <Label htmlFor={`${idPrefix}-delivery-source`}>Delivery Source</Label>
        <Select
          value={deliverySource}
          onValueChange={(value) =>
            onDeliverySourceChange((value ?? "supplier") as DeliverySource)
          }
        >
          <SelectTrigger
            id={`${idPrefix}-delivery-source`}
            className="w-full"
            aria-invalid={!!errors?.delivery_source}
          >
            <span data-slot="select-value" className="flex flex-1 text-left">
              {sourceLabel(deliverySource)}
            </span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="supplier">
              <span className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-muted-foreground" />
                Supplier
              </span>
            </SelectItem>
            <SelectItem value="in_house">
              <span className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-muted-foreground" />
                In-House
              </span>
            </SelectItem>
          </SelectContent>
        </Select>
        <FieldError message={errors?.delivery_source} />
        <p className="text-xs leading-[1.125rem] text-muted-foreground">
          {isInHouse
            ? "Delivered by our own rider."
            : "Delivered by the supplier."}
        </p>
      </div>

      {isInHouse ? (
        <div className="space-y-2 sm:col-span-2" data-field="employee_id">
          <Label
            htmlFor={`${idPrefix}-rider`}
            className="flex items-center gap-1.5"
          >
            <UserIcon className="h-3.5 w-3.5 text-muted-foreground" />
            Rider
          </Label>
          <Select
            value={employeeId}
            onValueChange={(value) => onEmployeeIdChange(value ?? "")}
          >
            <SelectTrigger
              id={`${idPrefix}-rider`}
              className="w-full"
              aria-invalid={!!errors?.employee_id}
            >
              {employeeId ? (
                <span data-slot="select-value" className="flex flex-1 text-left">
                  {selectedRider?.name ?? "Selected rider"}
                </span>
              ) : (
                <span
                  data-slot="select-value"
                  className="flex flex-1 text-left text-muted-foreground"
                >
                  Select rider
                </span>
              )}
            </SelectTrigger>
            <SelectContent>
              {riders.length > 0 ? (
                riders.map((rider) => (
                  <SelectItem key={rider.id} value={rider.id}>
                    {rider.name}
                  </SelectItem>
                ))
              ) : (
                <SelectItem value="__none" disabled>
                  No riders available
                </SelectItem>
              )}
            </SelectContent>
          </Select>
          <FieldError message={errors?.employee_id} />
        </div>
      ) : (
        <>
          <div className="space-y-2" data-field="delivery_number">
            <Label
              htmlFor={`${idPrefix}-delivery-number`}
              className="flex items-center gap-1.5"
            >
              Delivery Number
            </Label>
            <Input
              id={`${idPrefix}-delivery-number`}
              value={deliveryNumber}
              onChange={(event) => onDeliveryNumberChange(event.target.value)}
              placeholder="DR-…"
              className="font-mono"
              aria-invalid={!!errors?.delivery_number}
            />
            <FieldError message={errors?.delivery_number} />
          </div>

          <div className="space-y-2" data-field="delivery_person">
            <Label
              htmlFor={`${idPrefix}-delivery-person`}
              className="flex items-center gap-1.5"
            >
              <UserIcon className="h-3.5 w-3.5 text-muted-foreground" />
              Delivery Person
            </Label>
            <Input
              id={`${idPrefix}-delivery-person`}
              value={deliveryPerson}
              onChange={(event) => onDeliveryPersonChange(event.target.value)}
              placeholder="Full name"
              aria-invalid={!!errors?.delivery_person}
            />
            <FieldError message={errors?.delivery_person} />
          </div>
        </>
      )}
    </div>
  )
}

export default DeliverySourceFields
