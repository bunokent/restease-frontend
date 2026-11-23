import { useEffect, useState } from "react"
import { AlertCircle, ArrowLeft, ClipboardList, Info, Loader2 } from "lucide-react"
import { Link, useParams } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import ClientPreOrderForm from "@/components/pre_registration/ClientPreOrderForm"
import VisitorPreRegistrationForm from "@/components/pre_registration/VisitorPreRegistrationForm"
import { useAuth } from "@/contexts/AuthContext"
import { extractApiError } from "@/lib/apiError"
import { fetchServicePackages } from "@/services/service-package.service"
import type { ServicePackage } from "@/types/plan.type"

export default function PreRegister() {
    const { id } = useParams<{ id: string }>()
    const { user, loading: authLoading } = useAuth()
    const [packages, setPackages] = useState<ServicePackage[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [reloadKey, setReloadKey] = useState(0)

    useEffect(() => {
        let cancelled = false

        const load = async () => {
            setLoading(true)
            setError(null)
            try {
                const response = await fetchServicePackages({ status: "active" })
                if (!cancelled) {
                    setPackages((response?.data?.service_packages ?? []) as ServicePackage[])
                }
            } catch (err) {
                if (!cancelled) setError(extractApiError(err, "Failed to load service packages"))
            } finally {
                if (!cancelled) setLoading(false)
            }
        }

        load()
        return () => {
            cancelled = true
        }
    }, [reloadKey])

    if (loading || authLoading) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-muted/30">
                <div className="flex flex-col items-center gap-2">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">Loading pre-registration...</p>
                </div>
            </div>
        )
    }

    const isClient = user?.active_role === "client"
    const isStaff = Boolean(user && !isClient)

    if (error || packages.length === 0) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
                <Card className="w-full max-w-md">
                    <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
                        {error ? (
                            <AlertCircle className="h-10 w-10 text-destructive" />
                        ) : (
                            <ClipboardList className="h-10 w-10 text-muted-foreground" />
                        )}
                        <h1 className="text-lg font-semibold">
                            {error ? "Unable to load service packages" : "No packages available yet"}
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            {error ?? "Please check back later or browse our services."}
                        </p>
                        <div className="mt-2 flex flex-wrap justify-center gap-2">
                            {error && (
                                <Button variant="outline" onClick={() => setReloadKey((key) => key + 1)}>
                                    Try again
                                </Button>
                            )}
                            <Button render={<Link to="/services" />} variant="ghost">
                                Browse services
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-muted/30">
            <div className="border-b bg-background">
                <div className="container mx-auto px-4 py-6 sm:px-6 lg:px-8">
                    <Button
                        render={<Link to={id ? `/services/${id}` : "/"} />}
                        variant="ghost"
                        size="sm"
                        className="-ml-2 mb-3 h-7 text-muted-foreground"
                    >
                        <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
                        {id ? "Back to package" : "Back to home"}
                    </Button>
                    <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                        {isClient ? "Pre-order a service package" : "Pre-register for a service package"}
                    </h1>
                    <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
                        {isClient
                            ? "Choose a package and payment terms below. No payment is collected online; staff will review your request first."
                            : "Fill in your details, choose a package and payment terms below — all in one step. No payment is collected online; staff will review your request first."}
                    </p>
                </div>
            </div>

            <div className="container mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
                {isStaff ? (
                    <Card>
                        <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
                            <Info className="h-10 w-10 text-muted-foreground" />
                            <h2 className="text-lg font-semibold">Staff accounts cannot pre-register</h2>
                            <p className="max-w-md text-sm text-muted-foreground">
                                Pre-registration is available to visitors and clients only. Review incoming
                                submissions from your dashboard.
                            </p>
                            <Button render={<Link to={`/${user?.active_role}`} />}>
                                Go to dashboard
                            </Button>
                        </CardContent>
                    </Card>
                ) : isClient ? (
                    <ClientPreOrderForm packages={packages} initialPackageId={id} />
                ) : (
                    <VisitorPreRegistrationForm packages={packages} initialPackageId={id} />
                )}
            </div>
        </div>
    )
}
