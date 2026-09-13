import { Check, ChevronsUpDown, Plus } from "lucide-react"
import { useState } from "react"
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

interface CasketTypeComboboxProps {
  types: string[]
  value?: string
  onChange: (value: string) => void
  placeholder?: string
  allowCreate?: boolean
}

const CasketTypeCombobox = ({
  types,
  value,
  onChange,
  placeholder = "Select or type...",
  allowCreate = true,
}: CasketTypeComboboxProps) => {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState("")

  const filtered = types.filter((type) =>
    type.toLowerCase().includes(search.toLowerCase())
  )

  const isNewValue =
    allowCreate && search.trim() && !types.includes(search.trim())

  function handleSelect(selectedValue: string) {
    onChange(selectedValue)
    setOpen(false)
    setSearch("")
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between"
        >
          {value || placeholder}
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-full p-0">
        <Command>
          <CommandInput
            placeholder="Search or type new..."
            value={search}
            onValueChange={setSearch}
          />
          <CommandList>
            <CommandEmpty>
              {isNewValue ? (
                <div
                  className="flex cursor-pointer items-center gap-2 px-4 py-2 text-sm hover:bg-accent"
                  onClick={() => handleSelect(search.trim())}
                >
                  <Plus className="h-4 w-4" />
                  Add "{search.trim()}"
                </div>
              ) : (
                "No results found."
              )}
            </CommandEmpty>
            <CommandGroup>
              {filtered.map((type) => (
                <CommandItem
                  key={type}
                  value={type}
                  onSelect={() => handleSelect(type)}
                >
                  <Check
                    className={cn(
                      "mr-2 h-4 w-4",
                      value === type ? "opacity-100" : "opacity-0"
                    )}
                  />
                  {type}
                </CommandItem>
              ))}
              {isNewValue && (
                <CommandItem onSelect={() => handleSelect(search.trim())}>
                  <Plus className="mr-2 h-4 w-4" />
                  Add "{search.trim()}"
                </CommandItem>
              )}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

export default CasketTypeCombobox