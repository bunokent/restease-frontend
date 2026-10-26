import { Smartphone } from "lucide-react"

const ClientPortal = () => {
  return (
    <div className="flex min-h-full w-full items-center justify-center p-6 sm:p-10">
      <div className="w-full max-w-2xl rounded-2xl border bg-background p-8 text-center shadow-sm sm:p-12">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Smartphone className="h-8 w-8" />
        </div>

        <p className="mb-2 text-xs font-semibold tracking-[0.18em] text-primary uppercase">
          Client Portal
        </p>

        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Your client dashboard is in the RestEase mobile app
        </h1>

        <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-muted-foreground sm:text-base">
          We're putting the finishing touches on the RestEase mobile app. Your
          plan, payment, and service details will be available there. You can
          continue to use this portal to manage your account.
        </p>

        <p className="mt-6 text-xs text-muted-foreground">
          Coming soon for iOS and Android
        </p>
      </div>
    </div>
  )
}

export default ClientPortal
