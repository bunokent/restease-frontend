import { Search, RefreshCw, Plus } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"

interface Props {
    searchTerm: string
    onSearchChange: (value: string) => void
    statusFilter: string
    onStatusFilterChange: (value: string | null) => void
    onRefresh: () => void
    onCreate?: () => void
    isLoading?: boolean
}

const Header = ({
    searchTerm,
    onSearchChange,
    statusFilter,
    onStatusFilterChange,
    onRefresh,
    onCreate,
    isLoading,
}: Props) => {
    return (
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
                <h1 className="text-xl font-semibold">Funeral Cases</h1>
                <p className="text-sm text-muted-foreground">
                    Manage deceased profiles and interment schedules
                </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="relative">
                    <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        placeholder="Search case #, name..."
                        value={searchTerm}
                        onChange={(e) => onSearchChange(e.target.value)}
                        className="pl-8 sm:w-[240px]"
                    />
                </div>

                <Select value={statusFilter} onValueChange={onStatusFilterChange}>
                    <SelectTrigger className="sm:w-[140px]">
                        <SelectValue placeholder="Status" className={`capitalize`}/>
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">All Status</SelectItem>
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="ongoing">Ongoing</SelectItem>
                        <SelectItem value="completed">Completed</SelectItem>
                    </SelectContent>
                </Select>

                <Button
                    variant="outline"
                    size="icon"
                    onClick={onRefresh}
                    disabled={isLoading}
                    aria-label="Refresh"
                >
                    <RefreshCw
                        className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`}
                    />
                </Button>

                {onCreate && (
                    <Button onClick={onCreate}>
                        <Plus className="mr-1.5 h-4 w-4" />
                        New Case
                    </Button>
                )}
            </div>
        </div>
    )
}

export default Header