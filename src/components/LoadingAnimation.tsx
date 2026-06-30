import { Loader2 } from "lucide-react"

export const LoadingAnimation = () => (
  <div className="flex min-h-screen flex-col items-center justify-center bg-white dark:bg-black">
    <div className="mb-3">
      <img src="/st-william-logo.svg" className="w-50 md:w-65" alt="St. William Logo" />
    </div>
    <div className="relative">
      <Loader2 className="text-foreground animate-spin md:size-8"/>
    </div>
  </div>
)