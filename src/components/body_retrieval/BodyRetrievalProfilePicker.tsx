import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { Check, ChevronsUpDown, Loader2, Search } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { fetchAvailableProfiles } from "@/services/bodyRetrieval.service"
import type { AvailableDeceasedProfile } from "@/types/bodyRetrieval.type"

interface Props {
  value: AvailableDeceasedProfile | null
  onChange: (profile: AvailableDeceasedProfile | null) => void
  disabled?: boolean
  error?: string
}

/** "Dela Cruz, Juan Santos" — surnames first read better in a list. */
const profileLabel = (profile: AvailableDeceasedProfile) =>
  `${profile.l_name}, ${profile.f_name}${
    profile.m_name ? ` ${profile.m_name}` : ""
  }`.trim()

/**
 * Searchable picker for deceased profiles that already sit behind a funeral
 * case and still have no body retrieval record.
 */
const BodyRetrievalProfilePicker = ({
  value,
  onChange,
  disabled = false,
  error,
}: Props) => {
  const [open, setOpen] = useState(false)
  const [profiles, setProfiles] = useState<AvailableDeceasedProfile[]>([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const requestRef = useRef(0)

  /* ---------- Debounce the search box ---------- */
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300)
    return () => clearTimeout(timer)
  }, [search])

  /* ---------- Fetch on open / search ---------- */
  useEffect(() => {
    if (!open) return

    const requestId = ++requestRef.current
    let cancelled = false

    const load = async () => {
      setLoading(true)
      try {
        const res = await fetchAvailableProfiles(debouncedSearch)
        if (!cancelled && requestId === requestRef.current) setProfiles(res)
      } catch {
        if (!cancelled && requestId === requestRef.current) {
          toast.error("Failed to load deceased profiles")
        }
      } finally {
        if (!cancelled && requestId === requestRef.current) setLoading(false)
      }
    }

    void load()

    return () => {
      cancelled = true
    }
  }, [open, debouncedSearch])

  return (
    <div className="space-y-2">
      <Popover
        open={open}
        onOpenChange={(next) => {
          setOpen(next)
          if (!next) setSearch("")
        }}
      >
        <PopoverTrigger
          render={
            <Button
              type="button"
              variant="outline"
              role="combobox"
              aria-invalid={!!error}
              disabled={disabled}
              className={cn(
                "h-auto min-h-9 w-full justify-between py-2 font-normal",
                !value && "text-muted-foreground",
                error && "border-destructive"
              )}
            >
              <span className="min-w-0 truncate text-left">
                {value ? profileLabel(value) : "Select a deceased profile…"}
              </span>
              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
            </Button>
          }
        />

        <PopoverContent className="w-(--anchor-width) p-0" align="start">
          <Command shouldFilter>
            <CommandInput
              placeholder="Search by name…"
              value={search}
              onValueChange={setSearch}
            />
            <CommandList>
              {loading ? (
                <div className="flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading…
                </div>
              ) : (
                <>
                  <CommandEmpty>
                    No deceased profiles with a funeral case are waiting for a
                    retrieval.
                  </CommandEmpty>
                  <CommandGroup>
                    {profiles.map((profile) => {
                      const selected = profile.id === value?.id
                      const label = profileLabel(profile)
                      return (
                        <CommandItem
                          key={profile.id}
                          value={`${profile.id} ${label} ${profile.case_number ?? ""}`}
                          onSelect={() => {
                            onChange(profile)
                            setOpen(false)
                          }}
                        >
                          <Check
                            className={cn(
                              "mr-1 h-4 w-4 shrink-0",
                              selected ? "opacity-100" : "opacity-0"
                            )}
                          />
                          <span className="flex min-w-0 flex-col">
                            <span className="truncate text-sm font-medium">
                              {label}
                            </span>
                            <span className="truncate text-xs text-muted-foreground">
                              {profile.case_number
                                ? `Case ${profile.case_number}`
                                : "Funeral case"}
                              {profile.sex
                                ? ` · ${profile.sex.charAt(0).toUpperCase()}${profile.sex.slice(1)}`
                                : ""}
                              {profile.dob
                                ? ` · Born ${new Date(profile.dob).toLocaleDateString()}`
                                : ""}
                            </span>
                          </span>
                        </CommandItem>
                      )
                    })}
                  </CommandGroup>
                </>
              )}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {error ? (
        <p className="text-xs text-destructive">{error}</p>
      ) : (
        <p className="flex items-center gap-1 text-xs text-muted-foreground">
          <Search className="h-3 w-3" />
          Only profiles with a funeral case and no retrieval yet are listed.
        </p>
      )}
    </div>
  )
}

export default BodyRetrievalProfilePicker
