import { useLoaderData, useNavigate, useSearchParams } from "react-router-dom"
import { ArrowLeft, ChevronRight, FilePlus2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import CreateCaseForm from "@/components/case/create/CreateCaseForm"
import type { Client } from "@/types/plan.type"
import { fetchClientById, fetchClients } from "@/services/plan.service"
import { useAuth } from "@/contexts/AuthContext.tsx"
import { invalidateCache, DASHBOARD_CACHE_KEYS } from "@/lib/apiCache"

/* ============================================================
 * LOADER
 * ============================================================ */

/**
 * The client picker only preloads the first page. A deep link
 * (`…/cases/new?client=<id>`) may point past it, so that client is
 * fetched separately and put at the front.
 */
// eslint-disable-next-line react-refresh/only-export-components
export const caseCreateLoader = async ({ request }: { request: Request }) => {
  let clients: Client[] = []

  try {
    const res = await fetchClients("")
    clients = res?.data ?? []
  } catch (error) {
    console.error("Failed to load clients:", error)
  }

  const clientId = new URL(request.url).searchParams.get("client")

  if (clientId && !clients.some((c) => c.id === clientId)) {
    try {
      const client = await fetchClientById(clientId)
      if (client) clients = [client, ...clients]
    } catch (error) {
      console.error("Failed to load the linked client:", error)
    }
  }

  return { clients }
}

/* ============================================================
 * PAGE
 * ============================================================ */

const Create = () => {
  const loaded = useLoaderData() as { clients: Client[] }
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { user } = useAuth()

  // `?client=<id>` locks the flow to one client (e.g. from the client list).
  const clientId = searchParams.get("client")

  const backToCases = () => {
    const role = user?.active_role ?? "admin"
    navigate(`/${role}/cases`)
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* ---------- Breadcrumb bar ---------- */}
      <div className="flex shrink-0 items-center gap-1 border-b bg-background px-5 py-2.5">
        <Button
          variant="ghost"
          size="sm"
          className="-ml-2 gap-1.5 text-muted-foreground hover:text-foreground"
          onClick={backToCases}
        >
          <ArrowLeft className="h-4 w-4" />
          Back to cases
        </Button>

        <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/60" />

        <span className="flex items-center gap-1.5 text-xs font-medium">
          <FilePlus2 className="h-3.5 w-3.5 text-primary" />
          New Case
        </span>
      </div>

      {/* ---------- Flow ---------- */}
      <div className="min-h-0 flex-1 overflow-hidden">
        <CreateCaseForm
          clientId={clientId}
          clients={loaded.clients}
          onCancel={backToCases}
          onSuccess={() => {
            invalidateCache(DASHBOARD_CACHE_KEYS.cases)
            backToCases()
          }}
        />
      </div>
    </div>
  )
}

export default Create
