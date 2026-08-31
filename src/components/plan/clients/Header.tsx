import { Button } from "@/components/ui/button"
import { UserPlus, RefreshCw, Search, X } from "lucide-react"
import { Link } from "react-router-dom"

interface HeaderProps {
  onEnrollClick: () => void
  searchTerm: string
  onSearchChange: (value: string) => void
  statusFilter: string
  onStatusFilterChange: (status: string) => void
  onRefresh: () => void
  isLoading?: boolean
}

const Header = ({
  searchTerm,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  onRefresh,
  isLoading = false,
}: HeaderProps) => {
  return (
    <div className="mb-4 space-y-4">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-2">
          <h1 className="text-xl font-bold text-gray-900 dark:text-white sm:text-2xl">
            Clients
          </h1>
          <span className="text-sm text-muted-foreground">
            Manage your client list
          </span>
        </div>
        <Link to="/admin/clients/create" className="w-full sm:w-auto">
          <Button className="w-full sm:w-auto">
            <UserPlus className="h-4 w-4 mr-2" />
            <span className="sm:inline">New Client</span>
          </Button>
        </Link>
      </div>

      {/* Search & Filters Section */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 transform text-gray-400" />
          <input
            type="text"
            placeholder="Search clients..."
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full rounded-lg border border-gray-300 py-2 pl-10 pr-10 focus:border-transparent focus:ring-2 focus:ring-blue-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white sm:text-sm"
          />
          {searchTerm && (
            <button
              onClick={() => onSearchChange("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 transform text-gray-400 hover:text-gray-600"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-1.5 sm:gap-2">
            {["all", "active", "inactive"].map((status) => (
              <button
                key={status}
                onClick={() => onStatusFilterChange(status)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition-colors sm:px-4 sm:py-2 sm:text-sm ${
                  statusFilter === status
                    ? "bg-blue-600 text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                }`}
              >
                {status === "all" ? "All" : status}
              </button>
            ))}
          </div>

          <Button
            variant="outline"
            size="default"
            onClick={onRefresh}
            disabled={isLoading}
            className="cursor-pointer flex-1 sm:flex-none min-w-[40px]"
          >
            <RefreshCw
              className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`}
            />
            <span className="ml-2 sm:hidden">Refresh</span>
          </Button>
        </div>
      </div>
    </div>
  )
}

export default Header