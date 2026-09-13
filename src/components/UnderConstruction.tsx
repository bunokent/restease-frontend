import { Construction } from "lucide-react"

interface UnderConstructionProps {
  title?: string
  message?: string
  hint?: string
  badge?: string
  className?: string
}

const UnderConstruction = ({
  title = "Under Construction",
  message = "This page is currently under construction.",
  hint = "Some features may not be available yet. Please check back soon.",
  badge = "Coming soon",
  className = "",
}: UnderConstructionProps) => {
  return (
    <div
      className={`flex flex-1 flex-col items-center justify-center rounded-xl border-2 border-dashed border-amber-300 bg-amber-50/50 px-6 py-16 text-center dark:border-amber-700 dark:bg-amber-950/20 ${className}`}
    >
      <div className="mb-5 rounded-full bg-amber-100 p-4 dark:bg-amber-900/40">
        <Construction
          className="h-12 w-12 text-amber-500 dark:text-amber-400"
          strokeWidth={1.5}
        />
      </div>

      <h3 className="mb-2 text-lg font-semibold text-gray-900 dark:text-white">
        {title}
      </h3>

      <p className="mb-1 max-w-md text-sm text-gray-600 dark:text-gray-400">
        {message}
      </p>

      <p className="mb-6 max-w-md text-xs text-gray-500 dark:text-gray-500">
        {hint}
      </p>

      {badge && (
        <span className="inline-flex items-center rounded-full border border-amber-300 bg-amber-100 px-3 py-1 text-xs font-medium text-amber-700 dark:border-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
          {badge}
        </span>
      )}
    </div>
  )
}

export default UnderConstruction
