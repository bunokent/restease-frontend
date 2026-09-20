import {
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Check, ChevronRight } from "lucide-react"


const StepBadge = ({
    step,
    label,
    active,
    done,
}: {
    step: number
    label: string
    active: boolean
    done: boolean
}) => (
    <div className="flex items-center gap-2">
        <div
            className={
                "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold transition-colors " +
                (done
                    ? "border-emerald-500 bg-emerald-500 text-white"
                    : active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-muted-foreground/30 bg-background text-muted-foreground")
            }
        >
            {done ? <Check className="h-3 w-3" /> : step}
        </div>
        <span
            className={
                "text-xs font-medium " +
                (active || done ? "text-foreground" : "text-muted-foreground")
            }
        >
            {label}
        </span>
    </div>
)

interface Props {
    title: string
    description: string
    hasClient: boolean
    hasPackage: boolean
}

const Header = ({ title, description, hasClient, hasPackage }: Props) => (
    <DialogHeader className="shrink-0 border-b bg-muted/30 px-6 pb-4 pt-6">
        <div className="flex items-start justify-between gap-4">
            <div>
                <DialogTitle className="text-lg font-semibold">{title}</DialogTitle>
                <DialogDescription className="mt-0.5">{description}</DialogDescription>
            </div>

            <div className="hidden items-center gap-4 sm:flex">
                <StepBadge step={1} label="Client" active={!hasClient} done={hasClient} />
                <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
                <StepBadge
                    step={2}
                    label="Package"
                    active={hasClient && !hasPackage}
                    done={hasPackage}
                />
                <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
                <StepBadge
                    step={3}
                    label="Details"
                    active={hasClient && hasPackage}
                    done={false}
                />
            </div>
        </div>
    </DialogHeader>
)

export default Header