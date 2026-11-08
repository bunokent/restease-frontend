import CashReturnsPanel from "@/components/requisition/cash/returns/CashReturnsPanel"

/**
 * HR workspace for the unused cash returned against payroll cash
 * disbursements. Returns are created from a disbursement's details dialog.
 */
export default function HRCashReturnsIndex() {
  return (
    <CashReturnsPanel
      title="Cash Returns"
      description="Unused cash you returned against your cash disbursements."
    />
  )
}
