import { useState, useEffect, useMemo, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import {
  User,
  Loader2,
  UserPlus,
  TriangleAlert,
  ChevronDown,
} from "lucide-react"
import { toast } from "sonner"
import type { AxiosError } from "axios"

import type {
  CreateFuneralCaseRequest,
  FuneralCase,
  NewClientInline,
} from "@/types/case.type"
import type { BodyRetrievalRecord } from "@/types/bodyRetrieval.type"
import type { Client } from "@/types/plan.type"
import {
  createFuneralCase,
  createFuneralCaseWithNewClient,
} from "@/services/case.service"
import { fetchClients } from "@/services/plan.service"
import { fetchCasketOptions } from "@/services/manufacturing.service"
import type { CasketOption } from "@/types/manufacturing.type"
import type { NewPackageValue } from "@/components/case/create/NewPackageForm"

import Header from "./Header"
import BodyRetrievalPicker from "./BodyRetrievalPicker"
import ClientPicker from "./ClientPicker"
import ClientPackagePicker, {
  type BeneficiaryOption,
} from "./ClientPackagePicker"
import DeceasedProfileFields from "./DeceasedProfileFields"
import NewClientFields from "./NewClientFields"

/* ============================================================
 * PROPS
 * ============================================================ */

interface Props {
  /** Locks the flow to one client — e.g. `…/cases/new?client=<id>`. */
  clientId: string | null
  /** Clients already loaded by the route loader (optional). */
  clients?: Client[]
  /** Called after the case was created successfully. */
  onSuccess?: (newCase: FuneralCase) => void
  /** Called when the user backs out without creating a case. */
  onCancel: () => void
}

/* ============================================================
 * DEFAULTS
 * ============================================================ */

type ClientMode = "existing" | "new"

const DEFAULT_NEW_CLIENT: NewClientInline = {
  name: "",
  sex: "male",
  dob: "",
  address: "",
  contact_number: "",
  civil_status: "single",
  email: "",
}

const DEFAULTS: CreateFuneralCaseRequest = {
  body_retrieval_record_id: "",
  f_name: "",
  l_name: "",
  m_name: "",
  sex: "male",
  dob: "",
  place_of_death: "",
  civil_status: "single",
  religion: "",
  nationality: "",
  occupation: "",
  name_of_father: "",
  mother_maid_name: "",
  relationship: "",
  interment_type: "burial",
}

/* ============================================================
 * NAME HELPERS — used to work out whether the deceased is the
 * client / plan holder themselves.
 * ============================================================ */

type NameParts = {
  f_name?: string | null
  m_name?: string | null
  l_name?: string | null
  dob?: string | null
}

const normalize = (value?: string | null) =>
  (value ?? "").trim().toLowerCase().replace(/\s+/g, " ")

/** True when both names are present and identical once normalized. */
const sameName = (a?: string | null, b?: string | null): boolean => {
  const normalized = normalize(a)
  return normalized !== "" && normalized === normalize(b)
}

/** "l_name, f_name, m_name" → the individual name parts. */
const parseInlineName = (raw: string): NameParts => {
  const [l_name = "", f_name = "", m_name = ""] = (raw ?? "")
    .split(",")
    .map((s) => s.trim())

  return { f_name, l_name, m_name: m_name || null }
}

/** Comparable `YYYY-MM-DD` for both ISO and "F j, Y" dates. */
const toDateKey = (value?: string | null): string | null => {
  if (!value) return null

  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim())
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`

  const d = new Date(value)
  if (isNaN(d.getTime())) return null

  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`
}

/**
 * True when both identities are the same person.
 *
 * The first and last names have to line up; when both sides carry a date
 * of birth it has to line up as well. The middle name is not compared —
 * it is regularly missing on one of the two sides.
 *
 * Mirrors `FuneralCaseController::isSamePerson()` on the server.
 */
const isSamePerson = (a?: NameParts | null, b?: NameParts | null): boolean => {
  if (!a || !b) return false
  if (!sameName(a.f_name, b.f_name)) return false
  if (!sameName(a.l_name, b.l_name)) return false

  const dobA = toDateKey(a.dob)
  const dobB = toDateKey(b.dob)
  if (dobA && dobB) return dobA === dobB

  return true
}

/** The identity fields a deceased profile and a client have in common. */
const profileIdentity = (profile?: NameParts | null): NameParts | null =>
  profile
    ? { f_name: profile.f_name, l_name: profile.l_name, dob: profile.dob }
    : null

/** The client arranging the funeral is the informant — unless they died. */
const clientIsTheDeceased = (
  client: Client,
  deceased: NameParts | null
): boolean =>
  isSamePerson(deceased, {
    f_name: client.f_name,
    l_name: client.l_name,
    dob: client.dob,
  })

/** Informant defaults taken from the client that was just picked. */
const informantFromClient = (
  client: Client
): Pick<CreateFuneralCaseRequest, "informant_name" | "phone_number"> => ({
  informant_name:
    [client.f_name, client.m_name, client.l_name].filter(Boolean).join(" ") ||
    null,
  phone_number: client.contact_number?.trim() || null,
})

/* ============================================================
 * MAIN
 * ============================================================ */

/**
 * The create-case flow. Rendered by the dedicated page, so every visit
 * starts from a clean slate.
 */
const CreateCaseForm = ({
  clientId,
  clients: clientsProp = [],
  onSuccess,
  onCancel,
}: Props) => {
  const [submitting, setSubmitting] = useState(false)
  const [clientMode, setClientMode] = useState<ClientMode>("existing")
  const [selectedClientId, setSelectedClientId] = useState<string | null>(
    clientId
  )
  const [newClient, setNewClient] =
    useState<NewClientInline>(DEFAULT_NEW_CLIENT)

  // A deep link (`?client=<id>`) locks the picker, so there is no click to
  // seed the informant from — do it up front for that client as well.
  const [form, setForm] = useState<CreateFuneralCaseRequest>(() => {
    const lockedClient = clientId
      ? clientsProp.find((c) => c.id === clientId)
      : null

    return {
      ...DEFAULTS,
      ...(lockedClient ? informantFromClient(lockedClient) : {}),
    }
  })
  const [errors, setErrors] = useState<Record<string, string>>({})

  const [clients, setClients] = useState<Client[]>(clientsProp)
  const [loadingClients, setLoadingClients] = useState(
    !clientId && clientsProp.length === 0
  )
  /** Server-side client search — the page only ships one page of clients. */
  const [clientSearch, setClientSearch] = useState("")

  const [showNewPackage, setShowNewPackage] = useState(false)
  const [newPackage, setNewPackage] = useState<NewPackageValue>({
    service_package_id: null,
    service_start_date: "",
  })

  /* ---------- Casket upgrade ---------- */
  const [casketOptions, setCasketOptions] = useState<CasketOption[]>([])
  const [loadingCaskets, setLoadingCaskets] = useState(false)
  const [selectedCasketId, setSelectedCasketId] = useState<number | null>(null)

  /* ---------- Body retrieval record ---------- */
  const [retrievalRecord, setRetrievalRecord] =
    useState<BodyRetrievalRecord | null>(null)

  /* ---------- Who the deceased is ---------- */
  const [selectedBeneficiaryId, setSelectedBeneficiaryId] = useState<
    string | number | null
  >(null)
  /** The picked beneficiary — kept so its identity can be compared. */
  const [selectedBeneficiary, setSelectedBeneficiary] =
    useState<BeneficiaryOption | null>(null)
  /**
   * The user's own choice — it wins over the automatic guess.
   * `null` means the user has not decided yet, so the guess applies.
   */
  const [manualPlanHolder, setManualPlanHolder] = useState<boolean | null>(null)

  /* ---------- Derived ---------- */
  const hasExistingPackage = Boolean(form.client_package_id)
  const hasNewPackage =
    showNewPackage &&
    Boolean(newPackage.service_package_id) &&
    Boolean(newPackage.service_start_date)
  const hasPackage = hasExistingPackage || hasNewPackage

  const hasClient =
    clientMode === "existing"
      ? Boolean(selectedClientId)
      : Boolean(newClient.name.trim()) &&
        Boolean(newClient.dob) &&
        Boolean(newClient.address.trim()) &&
        Boolean(newClient.contact_number.trim())

  const hasRetrieval = Boolean(retrievalRecord)

  const activeClient = clients.find((c) => c.id === selectedClientId)

  const packages =
    clientMode === "existing" && activeClient?.packages
      ? activeClient.packages.filter(
          (p) => p.status === "ready_for_use" || p.status === "active"
        )
      : []

  /* ---------- Guess whether the deceased is the plan holder ---------- */
  /** The identity recorded on the retrieval, before any corrections. */
  const recordIdentity = useMemo<NameParts | null>(() => {
    const profile = retrievalRecord?.deceased_profile
    return profile
      ? { f_name: profile.f_name, l_name: profile.l_name, dob: profile.dob }
      : null
  }, [retrievalRecord])

  /** The identity the case is being linked to. */
  const clientIdentity = useMemo<NameParts | null>(() => {
    if (clientMode === "existing") {
      return activeClient
        ? {
            f_name: activeClient.f_name,
            l_name: activeClient.l_name,
            dob: activeClient.dob,
          }
        : null
    }

    const parts = parseInlineName(newClient.name)
    return {
      f_name: parts.f_name,
      l_name: parts.l_name,
      dob: newClient.dob || null,
    }
  }, [clientMode, activeClient, newClient.name, newClient.dob])

  /** The chosen beneficiary, unless it is the synthetic plan holder. */
  const beneficiaryIdentity = useMemo<NameParts | null>(() => {
    if (!selectedBeneficiary || selectedBeneficiary.isPlanHolder) return null

    const parts = parseInlineName(selectedBeneficiary.name)
    return {
      f_name: parts.f_name,
      l_name: parts.l_name,
      dob: selectedBeneficiary.beneficiary_birthdate || null,
    }
  }, [selectedBeneficiary])

  const autoPlanHolder = useMemo(
    () => isSamePerson(recordIdentity, clientIdentity),
    [recordIdentity, clientIdentity]
  )

  /* An explicit choice always wins over the automatic guess. */
  const isPlanHolderDeceased = manualPlanHolder ?? autoPlanHolder

  /**
   * Whether the client is the deceased on the record.
   *
   * `unknown` while no client is picked (or the new client has no name
   * yet) — there is nothing to compare against then.
   */
  const planHolderStatus = useMemo<"unknown" | "match" | "mismatch">(() => {
    if (!recordIdentity) return "unknown"
    if (!clientIdentity?.f_name || !clientIdentity?.l_name) return "unknown"

    return isSamePerson(recordIdentity, clientIdentity) ? "match" : "mismatch"
  }, [recordIdentity, clientIdentity])

  /**
   * Only the plan holder or a beneficiary that is the deceased on the
   * record may be clicked. Everybody else may belong to the package but
   * is not the person this case is about.
   */
  const canLinkPerson = useCallback(
    (person: BeneficiaryOption): boolean => {
      if (!recordIdentity) return true

      if (person.isPlanHolder) {
        return isSamePerson(recordIdentity, clientIdentity)
      }

      const parts = parseInlineName(person.name)
      return isSamePerson(recordIdentity, {
        f_name: parts.f_name,
        l_name: parts.l_name,
        dob: person.beneficiary_birthdate || null,
      })
    },
    [recordIdentity, clientIdentity]
  )

  /** "Juan Dela Cruz" — shown next to the restricted picker. */
  const deceasedDisplayName = useMemo(() => {
    const profile = retrievalRecord?.deceased_profile
    if (!profile) return null

    return [profile.f_name, profile.l_name].filter(Boolean).join(" ") || null
  }, [retrievalRecord])

  /**
   * The retrieval record fixes who the deceased is. The client itself may
   * be anybody — it merely owns the package — but a plan holder or
   * beneficiary linked as the deceased has to match the record.
   *
   * Mirrors `FuneralCaseController::assertDeceasedMatchesLinkedPerson()`.
   */
  const identityError = useMemo<{
    field: string
    message: string
  } | null>(() => {
    // Without a retrieval record the deceased is entered by hand.
    if (!recordIdentity) return null

    if (
      beneficiaryIdentity &&
      !isSamePerson(recordIdentity, beneficiaryIdentity)
    ) {
      return {
        field: "beneficiary_id",
        message:
          "The selected beneficiary does not match the deceased on the retrieval record.",
      }
    }

    if (isPlanHolderDeceased && planHolderStatus === "mismatch") {
      return {
        field: "client",
        message:
          "The deceased on the retrieval record is not the plan holder, so the client cannot be marked deceased.",
      }
    }

    return null
  }, [
    recordIdentity,
    beneficiaryIdentity,
    isPlanHolderDeceased,
    planHolderStatus,
  ])

  /* ---------- Client search (server-side, debounced) ---------- */
  useEffect(() => {
    if (clientMode !== "existing") return

    // The loader already handed us the first page — nothing to do until
    // the user actually searches for somebody.
    if (!clientSearch.trim() && clientsProp.length) return

    let cancelled = false

    const timer = setTimeout(() => {
      if (cancelled) return
      setLoadingClients(true)

      const term = clientSearch.trim()
      const query = term ? `?search=${encodeURIComponent(term)}` : ""

      fetchClients(query)
        .then((res: unknown) => {
          if (cancelled) return
          const payload = res as Client[] | { data?: Client[] }
          const next = Array.isArray(payload) ? payload : (payload?.data ?? [])

          // Merge instead of replace: the selected client must not
          // disappear from the list while the user searches around.
          setClients((prev) => {
            const byId = new Map(prev.map((c) => [c.id, c]))
            for (const c of next) byId.set(c.id, c)
            return [...byId.values()]
          })
        })
        .catch(() => {
          if (cancelled) return
          toast.error("Failed to load clients")
        })
        .finally(() => {
          if (!cancelled) setLoadingClients(false)
        })
    }, 250)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [clientSearch, clientMode, clientsProp.length])

  /* ---------- Casket upgrade options ---------- */
  useEffect(() => {
    let cancelled = false

    // Deferred so we don't call setState synchronously inside the effect body.
    setTimeout(() => {
      if (!cancelled) setLoadingCaskets(true)
    }, 0)

    fetchCasketOptions()
      .then((options) => {
        if (!cancelled) setCasketOptions(options ?? [])
      })
      .catch(() => {
        if (!cancelled) toast.error("Failed to load caskets")
      })
      .finally(() => {
        if (!cancelled) setLoadingCaskets(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  /* ---------- Field updaters ---------- */
  const setField = <K extends keyof CreateFuneralCaseRequest>(
    key: K,
    value: CreateFuneralCaseRequest[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => {
      if (!prev[key as string]) return prev
      const next = { ...prev }
      delete next[key as string]
      return next
    })
  }

  const setNewClientField = <K extends keyof NewClientInline>(
    key: K,
    value: NewClientInline[K]
  ) => {
    setNewClient((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => {
      const path = `new_client.${String(key)}`
      if (!prev[path]) return prev
      const next = { ...prev }
      delete next[path]
      return next
    })
  }

  /* ---------- Client / mode changes ---------- */

  /** A package always belongs to one client — drop the old selection. */
  const resetPackageSelection = () => {
    setForm((prev) => ({ ...prev, client_package_id: null }))
    setShowNewPackage(false)
    setSelectedCasketId(null)
    setSelectedBeneficiaryId(null)
    setSelectedBeneficiary(null)
    setManualPlanHolder(null)
  }

  const handleClientSelect = (client: Client) => {
    setSelectedClientId(client.id)
    resetPackageSelection()

    // Changing clients clears any manual "deceased is the plan holder"
    // choice, so an identity match with the retrieval's deceased is the
    // only case where the client cannot act as their own informant.
    if (!clientIsTheDeceased(client, recordIdentity)) {
      setForm((prev) => ({ ...prev, ...informantFromClient(client) }))
      setErrors((prev) => {
        const next = { ...prev }
        delete next.informant_name
        delete next.phone_number
        return next
      })
    }
  }

  const handleClientModeChange = (mode: ClientMode) => {
    setClientMode(mode)
    resetPackageSelection()
  }

  /* ---------- Body retrieval pick ---------- */
  const handleRetrievalSelect = (record: BodyRetrievalRecord | null) => {
    setRetrievalRecord(record)
    setSelectedBeneficiaryId(null)
    setSelectedBeneficiary(null)
    setManualPlanHolder(null)

    if (!record) {
      const client = clients.find((c) => c.id === selectedClientId)
      setForm(() => ({
        ...DEFAULTS,
        ...(client ? informantFromClient(client) : {}),
      }))
      return
    }

    const p = record.deceased_profile
    const deceasedIsClient =
      !!clientIdentity && isSamePerson(profileIdentity(p), clientIdentity)

    let informant: Pick<
      CreateFuneralCaseRequest,
      "informant_name" | "phone_number"
    > = {
      informant_name: p?.informant_name ?? null,
      phone_number: p?.phone_number ?? null,
    }

    if (deceasedIsClient) {
      informant = { informant_name: null, phone_number: null }
    } else if (activeClient) {
      const fallback = informantFromClient(activeClient)
      informant = {
        informant_name: informant.informant_name?.trim()
          ? informant.informant_name
          : fallback.informant_name,
        phone_number: informant.phone_number?.trim()
          ? informant.phone_number
          : fallback.phone_number,
      }
    }

    setForm((prev) => ({
      ...prev,
      body_retrieval_record_id: record.id,
      f_name: p?.f_name ?? "",
      l_name: p?.l_name ?? "",
      m_name: p?.m_name ?? "",
      sex: p?.sex ?? "male",
      dob: p?.dob ?? "",
      place_of_death: p?.place_of_death ?? "",
      civil_status: p?.civil_status ?? "single",
      religion: p?.religion ?? "",
      nationality: p?.nationality ?? "",
      occupation: p?.occupation ?? "",
      name_of_father: p?.name_of_father ?? "",
      mother_maid_name: p?.mother_maid_name ?? "",
      relationship: p?.relationship ?? "",
      informant_name: informant.informant_name,
      phone_number: informant.phone_number,
    }))
  }

  /* ---------- Validation ---------- */
  const validate = (): boolean => {
    const next: Record<string, string> = {}

    // Client side
    if (clientMode === "existing") {
      if (!selectedClientId) next.client = "Please select a client"
    } else {
      if (!newClient.name.trim())
        next["new_client.name"] = "Full name is required"
      if (!newClient.dob) next["new_client.dob"] = "Date of birth is required"
      if (!newClient.address.trim())
        next["new_client.address"] = "Address is required"
      if (!newClient.contact_number.trim())
        next["new_client.contact_number"] = "Contact number is required"
      if (newClient.email && !/^\S+@\S+\.\S+$/.test(newClient.email)) {
        next["new_client.email"] = "Invalid email address"
      }
    }

    // Package side
    if (!form.client_package_id && !showNewPackage) {
      next.client_package_id = "Select a package or create a new one"
    }
    if (showNewPackage) {
      if (!newPackage.service_package_id)
        next["new_package.service_package_id"] = "Service package is required"
      if (!newPackage.service_start_date)
        next["new_package.service_start_date"] =
          "Service start date is required"
    }

    // Deceased
    if (!form.f_name?.trim()) next.f_name = "First name is required"
    if (!form.l_name?.trim()) next.l_name = "Last name is required"
    if (!form.sex) next.sex = "Sex is required"

    // Informant name is required when the deceased is the plan holder —
    // the client fallback would be the deceased themselves.
    if (isPlanHolderDeceased && !form.informant_name?.trim()) {
      next.informant_name = "Informant name is required"
    }

    // The linked person has to be the deceased on the retrieval record.
    if (identityError && !next[identityError.field]) {
      next[identityError.field] = identityError.message
    }

    setErrors(next)
    return Object.keys(next).length === 0
  }

  /* ---------- Beneficiary / plan holder pick ---------- */
  const handleBeneficiarySelect = (b: BeneficiaryOption) => {
    const isPlanHolder = Boolean(b.isPlanHolder)

    // Track the picked person's id so the ring shows in the picker — real
    // beneficiaries carry their numeric id, the synthetic plan holder the
    // `plan_holder_<client-uuid>` sentinel. Only a numeric id is sent to
    // the API as beneficiary_id.
    setSelectedBeneficiaryId(b.id)
    setSelectedBeneficiary(b)
    setManualPlanHolder(isPlanHolder)

    setForm((prev) => {
      // A retrieval record owns the deceased's details — the person only
      // links the case, it does not seed the profile. The informant block
      // starts blank when the plan holder is the deceased: it is editable
      // (and required) then, and the client cannot be their own informant.
      if (retrievalRecord) {
        return isPlanHolder
          ? { ...prev, informant_name: "", phone_number: "", relationship: "" }
          : prev
      }

      // Filed without a retrieval record: the picked person is the
      // deceased, so seed the profile with what the package knows.
      const parts = parseInlineName(b.name)
      const next: CreateFuneralCaseRequest = {
        ...prev,
        f_name: parts.f_name ?? "",
        m_name: parts.m_name ?? "",
        l_name: parts.l_name ?? "",
        dob: b.beneficiary_birthdate || prev.dob,
      }

      if (isPlanHolder) {
        // The plan holder is the deceased — leave the informant block
        // blank for the user to fill in (the name is required).
        next.informant_name = ""
        next.phone_number = ""
        next.relationship = ""
      } else if (activeClient) {
        // The plan holder (client) arranges the funeral, so their details
        // are the informant's. The relationship is not pre-filled.
        next.informant_name =
          [activeClient.f_name, activeClient.m_name, activeClient.l_name]
            .filter(Boolean)
            .join(" ") || prev.informant_name
        next.phone_number =
          activeClient.contact_number ?? prev.phone_number
      }

      return next
    })

    // The auto-filled fields are no longer missing.
    setErrors((prev) => {
      const next = { ...prev }
      delete next.f_name
      delete next.l_name
      delete next.dob
      return next
    })

    toast.success(
      isPlanHolder
        ? `The plan holder is the deceased — their status becomes "deceased"`
        : retrievalRecord
          ? `Deceased linked to ${b.name}`
          : `Deceased details filled from ${b.name}`
    )
  }

  /* ---------- Plan holder toggle ---------- */
  const handlePlanHolderToggle = (checked: boolean) => {
    setManualPlanHolder(checked)

    if (checked) {
      setSelectedBeneficiaryId(null)
      setSelectedBeneficiary(null)
      // The deceased is the plan holder — the informant block cannot
      // default to the client, so it starts blank (name required).
      setForm((prev) => ({
        ...prev,
        informant_name: "",
        phone_number: "",
        relationship: "",
      }))
    }
  }

  /* ---------- Submit ---------- */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return
    setSubmitting(true)

    try {
      const payload: CreateFuneralCaseRequest = {
        // The retrieval record this case is filed from, when one
        // was picked — the case may also be filed from scratch.
        body_retrieval_record_id: retrievalRecord?.id ?? null,

        // Deceased — corrections on top of the retrieval record
        f_name: form.f_name?.trim() || null,
        l_name: form.l_name?.trim() || null,
        m_name: form.m_name?.trim() || null,
        sex: form.sex ?? null,
        dob: form.dob || null,
        place_of_death: form.place_of_death?.trim() || null,
        civil_status: form.civil_status ?? null,
        religion: form.religion?.trim() || null,
        nationality: form.nationality?.trim() || null,
        occupation: form.occupation?.trim() || null,
        name_of_father: form.name_of_father?.trim() || null,
        mother_maid_name: form.mother_maid_name?.trim() || null,
        relationship: form.relationship?.trim() || null,
        // The informant block: when the deceased is the plan holder the
        // client fallback would be the deceased themselves, so whatever
        // the user typed here is what has to be stored.
        informant_name: form.informant_name?.trim() || null,
        phone_number: form.phone_number?.trim() || null,
        interment_type: form.interment_type ?? null,

        // The wake is scheduled from the wake board afterwards, so the
        // case starts without a location or interment details.

        // Package — mutually exclusive
        ...(hasNewPackage
          ? {
              new_package: {
                service_package_id: newPackage.service_package_id!,
                service_start_date: newPackage.service_start_date,
              },
            }
          : {
              client_package_id: form.client_package_id,
              ...(selectedCasketId ? { casket_id: selectedCasketId } : {}),
            }),

        // Inline client — only when registering new
        ...(clientMode === "new"
          ? {
              new_client: {
                name: newClient.name.trim(),
                sex: newClient.sex,
                dob: newClient.dob,
                address: newClient.address.trim(),
                contact_number: newClient.contact_number.trim(),
                civil_status: newClient.civil_status,
                email: newClient.email?.trim() || null,
              },
            }
          : {}),

        // beneficiary (only when an existing package is used) — only real
        // beneficiaries carry their numeric id; the plan holder uses the
        // `plan_holder_<uuid>` sentinel and is tracked via is_plan_holder.
        ...(typeof selectedBeneficiaryId === "number" &&
        selectedBeneficiaryId > 0 &&
        !hasNewPackage
          ? { beneficiary_id: selectedBeneficiaryId }
          : {}),

        // The deceased may be the client / plan holder themselves
        is_plan_holder: isPlanHolderDeceased,
      }

      // Existing client → route-bound endpoint
      // New client     → inline endpoint (no client in route)
      const result =
        clientMode === "existing" && selectedClientId
          ? await createFuneralCase(selectedClientId, payload)
          : await createFuneralCaseWithNewClient(payload)

      if (result) {
        toast.success(result.message || "Funeral case created")
        onSuccess?.(result.data)
      } else {
        toast.error("Failed to create case")
      }
    } catch (error) {
      const axiosError = error as AxiosError<{
        message?: string
        errors?: Record<string, string[]>
      }>
      const backendErrors = axiosError.response?.data?.errors
      if (backendErrors) {
        const flat: Record<string, string> = {}
        for (const [key, msgs] of Object.entries(backendErrors)) {
          flat[key] = msgs[0] ?? "Invalid value"
        }
        setErrors(flat)
        toast.error(Object.values(flat)[0] ?? "Validation failed")
      } else {
        toast.error(
          axiosError.response?.data?.message ?? "Failed to create case"
        )
      }
    } finally {
      setSubmitting(false)
    }
  }

  /* ---------- Copy ---------- */
  const headerDescription = useMemo(() => {
    if (!retrievalRecord) {
      return "Optionally file from a body retrieval record, then link a client and a package. The wake is scheduled afterwards."
    }
    if (clientMode === "new") {
      return "Register a new client and file their first funeral case."
    }
    if (clientId && activeClient) {
      return `Filing a case for ${activeClient.f_name} ${activeClient.l_name}`
    }
    return "Pick a client and a package. The wake is scheduled afterwards."
  }, [clientMode, clientId, activeClient, retrievalRecord])

  const footerHint = identityError
    ? identityError.message
    : hasClient && hasPackage
      ? "Ready to create"
      : "Complete the highlighted steps to continue"

  /* ============================================================
   * RENDER
   * ============================================================ */

  return (
    <div className="flex h-full min-h-0 flex-col">
      <Header
        title="Create Funeral Case"
        description={headerDescription}
        hasRetrieval={hasRetrieval}
        hasClient={hasClient}
        hasPackage={hasPackage}
      />

      <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
        <div className="flex min-h-0 flex-1 overflow-hidden">
          {/* ---------- LEFT ---------- */}
          <aside className="flex w-full max-w-sm shrink-0 flex-col overflow-y-auto border-r bg-muted/10 p-6 sm:max-w-md md:w-3/5 md:max-w-none">
            {/* ---------- Body retrieval record ---------- */}
            <Collapsible defaultOpen={true}>
              <CollapsibleTrigger
                className="w-full flex items-center justify-between gap-2 px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted/50 rounded-md"
              >
                Body Retrieval Record (Optional)
                <ChevronDown
                  className="h-3 w-3 shrink-0 transition-transform duration-200"
                />
              </CollapsibleTrigger>
              <CollapsibleContent>
                <BodyRetrievalPicker
                  value={retrievalRecord?.id ?? null}
                  onSelect={handleRetrievalSelect}
                  error={errors.body_retrieval_record_id}
                />
              </CollapsibleContent>
            </Collapsible>

            <Separator className="my-6" />

            {/* Mode toggle — hidden if a client is locked via props */}
            {!clientId && (
              <div className="mb-4 flex rounded-md border p-1">
                <button
                  type="button"
                  onClick={() => handleClientModeChange("existing")}
                  className={`flex-1 rounded-sm px-3 py-1.5 text-xs font-medium transition ${
                    clientMode === "existing"
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-muted"
                  }`}
                >
                  Existing Client
                </button>
                <button
                  type="button"
                  onClick={() => handleClientModeChange("new")}
                  className={`flex flex-1 items-center justify-center gap-1 rounded-sm px-3 py-1.5 text-xs font-medium transition ${
                    clientMode === "new"
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-muted"
                  }`}
                >
                  <UserPlus className="h-3 w-3" />
                  New Client
                </button>
              </div>
            )}

            {clientMode === "existing" ? (
              <ClientPicker
                lockedClientId={clientId}
                clients={clients}
                selectedClientId={selectedClientId}
                onSelect={handleClientSelect}
                onSearchChange={setClientSearch}
                loading={loadingClients}
                error={errors.client}
              />
            ) : (
              <NewClientFields
                values={newClient}
                onChange={setNewClientField}
                errors={errors}
              />
            )}

            <Separator className="my-6" />

            <ClientPackagePicker
              hasClient={hasClient}
              client={activeClient}
              packages={packages}
              selectedPackageId={form.client_package_id ?? null}
              onSelectPackage={(id) => {
                setField("client_package_id", id)
                setShowNewPackage(false)
                setSelectedCasketId(null)
                setNewPackage({
                  service_package_id: null,
                  service_start_date: "",
                })
                setSelectedBeneficiaryId(null)
                setSelectedBeneficiary(null)
                setManualPlanHolder(null)
              }}
              showNewPackage={showNewPackage}
              onToggleNewPackage={(next) => {
                setShowNewPackage(next)
                if (next) setSelectedCasketId(null)
                if (next) setField("client_package_id", null)
              }}
              newPackage={newPackage}
              onNewPackageChange={setNewPackage}
              caskets={casketOptions}
              loadingCaskets={loadingCaskets}
              selectedCasketId={selectedCasketId}
              onSelectCasket={setSelectedCasketId}
              onBeneficiarySelect={handleBeneficiarySelect}
              canSelectPerson={canLinkPerson}
              deceasedName={deceasedDisplayName}
              selectedBeneficiaryId={selectedBeneficiaryId}
              errors={errors}
            />

            {identityError && (
              <div className="mt-3 flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/5 p-2.5 text-[11px] text-destructive">
                <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{identityError.message}</span>
              </div>
            )}
          </aside>

          {/* ---------- RIGHT ---------- */}
          <section className="flex min-w-0 flex-1 flex-col overflow-y-auto px-6 py-5 md:w-2/5 md:flex-none">
            <div className="mx-auto w-full max-w-3xl">
              <div className="mb-2.5 flex items-center gap-2">
                <User className="h-3.5 w-3.5 text-muted-foreground" />
                <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                  Deceased Information
                </h3>
              </div>

              {/* ---------- Plan holder flag ---------- */}
              <label
                className={
                  "mb-3 flex items-start gap-2.5 rounded-md border border-dashed bg-muted/10 px-3 py-2.5 " +
                  (planHolderStatus === "mismatch"
                    ? "opacity-60"
                    : "cursor-pointer")
                }
              >
                  <Checkbox
                    checked={isPlanHolderDeceased}
                    disabled={planHolderStatus === "mismatch"}
                    onCheckedChange={(checked) =>
                      handlePlanHolderToggle(checked === true)
                    }
                    className="mt-0.5"
                  />
                  <span className="text-xs">
                    <span className="font-medium">
                      The deceased is the plan holder
                    </span>
                    <span className="mt-0.5 block text-[11px] text-muted-foreground">
                      {planHolderStatus === "mismatch"
                        ? "The deceased on the retrieval record is not the plan holder."
                        : planHolderStatus === "unknown" && recordIdentity
                          ? "Pick the client to confirm whether they are the deceased."
                          : 'The client\'s plan holder status becomes "deceased".'}
                    </span>
                  </span>
                </label>

                <DeceasedProfileFields
                  values={form}
                  onChange={setField}
                  errors={errors}
                  locked={Boolean(retrievalRecord)}
                  isPlanHolderDeceased={isPlanHolderDeceased}
                />
            </div>
          </section>
        </div>

        {/* ---------- FOOTER ---------- */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-t bg-background/95 px-6 py-4">
          <p className="hidden text-xs text-muted-foreground sm:block">
            {footerHint}
          </p>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={
                submitting ||
                !hasClient ||
                !hasPackage ||
                Boolean(identityError)
              }
            >
              {submitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating…
                </>
              ) : (
                "Create Case"
              )}
            </Button>
          </div>
        </div>
      </form>
    </div>
  )
}

export default CreateCaseForm
