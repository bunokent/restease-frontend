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
import { Link } from "react-router-dom"

interface Props {
    searchTerm: string
    onSearchChange: (value: string) => void
    statusFilter: string
    onStatusFilterChange: (value: string) => void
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
    isLoading,
}: Props) => {
    return (
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
                <h1 className="text-xl font-semibold">Clients</h1>
                <p className="text-sm text-muted-foreground">
                    Manage your client list
                </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="relative">
                    <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        placeholder="Search name, phone, email…"
                        value={searchTerm}
                        onChange={(e) => onSearchChange(e.target.value)}
                        className="pl-8 sm:w-[240px]"
                    />
                </div>

                <Select
                    value={statusFilter}
                    onValueChange={(value) => onStatusFilterChange(value ?? "all")}
                >
                    <SelectTrigger className="sm:w-[140px]">
                        <SelectValue
                            placeholder="Status"
                            className="capitalize"
                        />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">All Status</SelectItem>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="inactive">Inactive</SelectItem>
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

                <Link to="/admin/clients/create">
                    <Button>
                        <Plus className="mr-1.5 h-4 w-4" />
                        New Client
                    </Button>
                </Link>
            </div>
        </div>
    )
}

export default Header