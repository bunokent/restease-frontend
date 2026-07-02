import { AlertCircle } from "lucide-react"

const Unauthorized = () => {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
      <div className="mb-4 rounded-full bg-destructive/10 p-3">
        <AlertCircle className="h-12 w-12 text-destructive" />
      </div>
      <h1 className="text-2xl font-semibold tracking-tight">
        Access Denied
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        You don't have permission to view this page.
      </p>
    </div>
  )
}

export default Unauthorized;
