import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Package,
  X,
  AlertCircle,
  Loader2,
  Users,
  UserCheck,
  Lock,
  TrendingUp,
} from "lucide-react"
import type { Beneficiary, Client, ClientPackage } from "@/types/plan.type"
import type { CasketOption } from "@/types/manufacturing.type"
import NewPackageForm, { type NewPackageValue } from "./NewPackageForm"

/**
 * A synthetic Beneficiary built from the plan holder (client).
 *
 * Real beneficiaries carry their numeric id; the plan holder row carries
 * the `plan_holder_<client-uuid>` sentinel so the ring in the picker can
 * match it without colliding with a real id.
 */
export type BeneficiaryOption = Omit<Beneficiary, "id"> & {
  id: number | string
  isPlanHolder?: boolean
}

/** API prices may arrive as "12,000.00" — read them as numbers. */
const toNumber = (value: unknown): number => {
  if (typeof value === "number") return value
  return Number(String(value ?? "").replace(/,/g, "")) || 0
}

const formatPeso = (value: number): string =>
  new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    maximumFractionDigits: 2,
  }).format(value)

/** "Wood (Brown, Medium)" — the casket's type with its color and size. */
const casketTypeLabel = (
  type: string,
  color?: string | null,
  size?: string | null
): string => {
  const parts = [color, size].filter(Boolean).join(", ")
  return parts ? `${type} (${parts})` : type
}

interface Props {
  hasClient: boolean
  client?: Client | null
  packages: ClientPackage[]
  loadingPackages?: boolean
  selectedPackageId: number | null
  onSelectPackage: (id: number | null) => void

  showNewPackage: boolean
  onToggleNewPackage: (next: boolean) => void
  newPackage: NewPackageValue
  onNewPackageChange: (next: NewPackageValue) => void

  /** Caskets available for an upgrade while filing the case. */
  caskets?: CasketOption[]
  loadingCaskets?: boolean
  selectedCasketId?: number | null
  onSelectCasket?: (id: number | null) => void

  onBeneficiarySelect?: (beneficiary: BeneficiaryOption) => void

  /**
   * Restricts who may be linked as the deceased. When it returns false the
   * row is shown but cannot be clicked.
   */
  canSelectPerson?: (person: BeneficiaryOption) => boolean
  /** The deceased on the retrieval record, used for the hint. */
  deceasedName?: string | null

  selectedBeneficiaryId?: number | string | null
  errors?: Record<string, string>
}

const ClientPackagePicker = ({
  hasClient,
  client,
  packages,
  loadingPackages = false,
  selectedPackageId,
  onSelectPackage,
  showNewPackage,
  onToggleNewPackage,
  newPackage,
  onNewPackageChange,
  caskets = [],
  loadingCaskets = false,
  selectedCasketId = null,
  onSelectCasket,
  onBeneficiarySelect,
  canSelectPerson,
  deceasedName,
  selectedBeneficiaryId,
  errors,
}: Props) => {
  const selectedPackage = packages.find((p) => p.id === selectedPackageId)
  const selectedLabel = selectedPackage
    ? `${selectedPackage.package_no ? `${selectedPackage.package_no} • ` : ""}${
        selectedPackage.service_package?.name ?? "Package"
      }`
    : null

  /* ---------- Casket upgrade ---------- */
  const carriedCasket = selectedPackage?.casket ?? null
  const servicePackageCasket = selectedPackage?.service_package?.casket ?? null
  // The casket the package currently carries: its own upgraded one when
  // present, otherwise the one included in the service package.
  const includedCasket = carriedCasket ?? servicePackageCasket
  const includedCasketPrice = toNumber(includedCasket?.price)
  const hasUpgradedCasket = Boolean(
    carriedCasket && carriedCasket.id !== servicePackageCasket?.id
  )
  // Package Total — the package detail's actual amount, which already
  // includes any earlier casket upgrade. Falls back to the service package
  // price only when the detail is not loaded.
  const detailTotal = selectedPackage?.details?.[0]?.total_amount
  const packageTotal =
    detailTotal != null
      ? toNumber(detailTotal)
      : toNumber(selectedPackage?.service_package?.price)
  const upgradeOptions = caskets.filter(
    (c) => toNumber(c.price) > includedCasketPrice
  )
  const selectedUpgrade =
    upgradeOptions.find((c) => c.value === selectedCasketId) ?? null
  // Additional Package Cost = Upgraded Package Total − Package Total.
  const additionalPackageCost = selectedUpgrade
    ? toNumber(selectedUpgrade.price) - includedCasketPrice
    : 0
  const projectedTotal = packageTotal + additionalPackageCost
  const includedCasketLabel = includedCasket
    ? [includedCasket.color, includedCasket.type].filter(Boolean).join(" ") +
      " Casket"
    : null

  /* One beneficiary per package detail — collect active ones */
  const packageBeneficiaries: BeneficiaryOption[] =
    selectedPackage?.details
      ?.map((d) => d.beneficiary)
      .filter((b): b is Beneficiary => !!b && b.status === "active") ?? []

  /* Include the plan holder as a selectable option — unless deceased.
   * A deceased plan holder must not appear here, otherwise they could be
   * picked as the deceased on a new case and create a duplicate deceased
   * profile record. */
  const planHolderAsBeneficiary: BeneficiaryOption | null =
    client && client.status !== "deceased"
      ? {
        id: `plan_holder_${client.id}`,
        name:
          [client.l_name ?? "", client.f_name ?? "", client.m_name ?? ""]

            .filter(Boolean)
            .join(", ")
            .trim() || "Plan Holder",
        beneficiary_birthdate: client.dob ?? "",
        beneficiary_relationship: "Plan Holder",
        status: "active",
        isPlanHolder: true,
        client_package_detail_id: 0,
      }
    : null

  const beneficiaries: BeneficiaryOption[] = planHolderAsBeneficiary
    ? [planHolderAsBeneficiary, ...packageBeneficiaries]
    : packageBeneficiaries

  /** Only the person who is the deceased on the record may be linked. */
  const selectable = (person: BeneficiaryOption) =>
    canSelectPerson ? canSelectPerson(person) : true

  const selectableCount = beneficiaries.filter(selectable).length
  const restricted = Boolean(deceasedName)

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/10">
            <Package className="h-3.5 w-3.5 text-primary" />
          </div>
          <h3 className="text-sm font-semibold">
            Client Package <span className="text-red-500">*</span>
          </h3>
          {hasClient && !showNewPackage && !loadingPackages && (
            <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
              {packages.length} {packages.length === 1 ? "package" : "packages"}
            </span>
          )}
        </div>

        {hasClient && !showNewPackage && packages.length > 0 && (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="h-7 text-xs"
            onClick={() => onToggleNewPackage(true)}
          >
            + New Package
          </Button>
        )}
      </div>

      {!hasClient ? (
        <p className="rounded-md border border-dashed px-3 py-4 text-center text-xs text-muted-foreground">
          Select a client to view their packages
        </p>
      ) : showNewPackage ? (
        <div className="rounded-lg border p-4">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-xs font-semibold text-foreground">
              New Package (one-time payment)
            </p>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="h-6 w-6"
              onClick={() => onToggleNewPackage(false)}
              aria-label="Cancel adding package"
            >
              <X className="h-3.5 w-3.5" />
            </Button>
          </div>
          <NewPackageForm
            value={newPackage}
            onChange={onNewPackageChange}
            errors={errors}
          />
        </div>
      ) : loadingPackages ? (
        <div className="flex items-center justify-center gap-2 rounded-md border border-dashed px-3 py-4 text-xs text-muted-foreground">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          Loading packages…
        </div>
      ) : packages.length === 0 ? (
        <div className="rounded-md border border-dashed p-3 text-center">
          <AlertCircle className="mx-auto mb-1.5 h-4 w-4 text-amber-500" />
          <p className="text-xs text-muted-foreground">
            No active packages for this client.
          </p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="mt-2 h-7 text-xs"
            onClick={() => onToggleNewPackage(true)}
          >
            Add a package
          </Button>
        </div>
      ) : (
        <>
          <Select
            value={selectedPackageId}
            onValueChange={(v) => onSelectPackage(v)}
          >
            <SelectTrigger className="h-10 w-full">
              <SelectValue placeholder="Select a client package">
                {selectedLabel}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {packages.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.package_no && (
                    <span className="mr-1 font-mono text-[11px] text-muted-foreground">
                      {p.package_no} •
                    </span>
                  )}
                  {p.service_package?.name ?? "Package"}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* ---------- Casket upgrade ---------- */}
          {selectedPackage && (
            <div className="rounded-lg border bg-background p-3">
              <div className="mb-2 flex items-center gap-1.5">
                <TrendingUp className="h-3.5 w-3.5 text-muted-foreground" />
                <p className="text-xs font-semibold">Casket Upgrade</p>
                <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                  Optional
                </span>
              </div>

              {includedCasketLabel && (
                <p className="mb-2 text-[11px] text-muted-foreground">
                  {hasUpgradedCasket ? "Current casket" : "Included"}:{" "}
                  {includedCasketLabel} • {formatPeso(includedCasketPrice)}
                  {hasUpgradedCasket && (
                    <span className="ml-1 rounded-full bg-muted px-1.5 py-0.5 text-[9px] font-medium">
                      upgraded
                    </span>
                  )}
                </p>
              )}

              {loadingCaskets ? (
                <div className="flex items-center justify-center gap-2 rounded-md border border-dashed px-3 py-3 text-xs text-muted-foreground">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Loading caskets…
                </div>
              ) : upgradeOptions.length === 0 ? (
                <p className="rounded-md border border-dashed px-3 py-2 text-[11px] text-muted-foreground">
                  No higher-value casket is available for this package.
                </p>
              ) : (
                <>
                  <Select
                    value={selectedUpgrade ? String(selectedUpgrade.value) : "included"}
                    onValueChange={(v) =>
                      onSelectCasket?.(v === "included" ? null : Number(v))
                    }
                  >
                    <SelectTrigger className="h-10 w-full">
                      <SelectValue placeholder="Keep the included casket">
                        {selectedUpgrade
                          ? selectedUpgrade.label
                          : "Keep the included casket"}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="included">
                        Keep the included casket
                      </SelectItem>
                      {upgradeOptions.map((c) => {
                        const optionPrice = toNumber(c.price)
                        const optionAdditional =
                          optionPrice - includedCasketPrice

                        return (
                          <SelectItem key={c.value} value={String(c.value)}>
                            <div className="flex w-full items-center justify-between gap-2">
                              <span
                                className="min-w-0 flex-1 truncate"
                                title={`${c.type} (${c.color}, ${c.size})`}
                              >
                                {casketTypeLabel(c.type, c.color, c.size)}
                              </span>
                              <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">
                                {formatPeso(optionPrice)}
                              </span>
                              <span className="shrink-0 text-[11px] font-medium tabular-nums text-amber-600 dark:text-amber-400">
                                +{formatPeso(optionAdditional)}
                              </span>
                            </div>
                          </SelectItem>
                        )
                      })}
                    </SelectContent>
                  </Select>

                  <div className="mt-1.5 space-y-1">
                    {/* Package Total — the package's actual current amount */}
                    <div className="flex items-center justify-between rounded-md bg-muted/50 px-2 py-1 text-[10px] text-muted-foreground">
                      <span>Package Total</span>
                      <span className="tabular-nums">
                        {formatPeso(packageTotal)}
                      </span>
                    </div>

                    {/* Additional Package Cost — what the selected casket adds */}
                    <div className="flex items-center justify-between rounded-md border border-amber-200/70 bg-amber-50/70 px-2 py-1 text-[10px] text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-amber-300">
                      <span>Additional Package Cost</span>
                      <span className="font-medium tabular-nums">
                        +{formatPeso(additionalPackageCost)}
                      </span>
                    </div>

                    {/* Upgraded package total */}
                    <div className="flex items-center justify-between rounded-md border border-border px-2 py-1.5 text-[11px] font-semibold">
                      <span className="text-muted-foreground">
                        Upgraded Package Total
                      </span>
                      <span className="tabular-nums">
                        {formatPeso(projectedTotal)}
                      </span>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* ---------- Plan holder and beneficiaries ---------- */}
          {selectedPackage && beneficiaries.length > 0 && (
            <div className="rounded-lg border bg-background p-3">
              <div className="mb-2 flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-muted-foreground" />
                <p className="text-xs font-semibold">
                  Plan Holder &amp; Beneficiaries
                </p>
                <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                  {beneficiaries.length}
                </span>
              </div>
              <p className="mb-2 text-[11px] text-muted-foreground">
                {restricted
                  ? `Only ${deceasedName} — the deceased on the retrieval record — can be linked.`
                  : "Click one to link them as the deceased."}
              </p>
              <ul className="space-y-1">
                {beneficiaries.map((b) => {
                  const isSelected = b.id === selectedBeneficiaryId
                  const isSelectable = selectable(b)

                  return (
                    <li key={b.id}>
                      <button
                        type="button"
                        disabled={!isSelectable}
                        aria-disabled={!isSelectable}
                        aria-label={
                          isSelectable
                            ? undefined
                            : `${b.name} (not the deceased on the retrieval record)`
                        }
                        title={
                          isSelectable
                            ? undefined
                            : "Not the deceased on the retrieval record"
                        }
                        onClick={() => isSelectable && onBeneficiarySelect?.(b)}
                        className={
                          "group flex w-full items-center justify-between gap-2 rounded-md border px-2 py-1.5 text-left text-xs transition-colors " +
                          (!isSelectable
                            ? "cursor-not-allowed border-transparent opacity-45"
                            : isSelected
                              ? "border-primary/60 bg-primary/10"
                              : "border-transparent hover:border-primary/30 hover:bg-primary/5")
                        }
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <p className="truncate font-medium">{b.name}</p>
                            {b.isPlanHolder && (
                              <span className="shrink-0 rounded-full border border-rose-200 bg-rose-50 px-1.5 py-0.5 text-[9px] font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950 dark:text-rose-400">
                                Plan Holder
                              </span>
                            )}
                          </div>
                          <p className="truncate text-[11px] text-muted-foreground">
                            {b.beneficiary_relationship}
                            {b.beneficiary_birthdate &&
                              ` • born ${b.beneficiary_birthdate}`}
                          </p>
                        </div>
                        {isSelectable ? (
                          <UserCheck
                            className={
                              "h-3.5 w-3.5 shrink-0 transition-opacity " +
                              (isSelected
                                ? "text-primary opacity-100"
                                : "text-muted-foreground opacity-0 group-hover:opacity-100")
                            }
                          />
                        ) : (
                          <Lock className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                        )}
                      </button>
                    </li>
                  )
                })}
              </ul>

              {restricted && selectableCount === 0 && (
                <p className="mt-2 rounded-md border border-dashed px-2 py-1.5 text-[11px] text-muted-foreground">
                  None of them is the deceased on the retrieval record. The case
                  is filed without linking a person.
                </p>
              )}
            </div>
          )}
        </>
      )}

      {errors?.client_package_id && !showNewPackage && (
        <p className="text-xs text-destructive">{errors.client_package_id}</p>
      )}

      {errors?.casket_id && !showNewPackage && (
        <p className="text-xs text-destructive">{errors.casket_id}</p>
      )}

      {errors?.beneficiary_id && (
        <p className="text-xs text-destructive">{errors.beneficiary_id}</p>
      )}
    </div>
  )
}

export default ClientPackagePicker
