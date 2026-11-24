import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Save, Plus, Trash2 } from "lucide-react"
import { getSystemSetting, updateSystemSetting } from "@/services/case.service"
import { fetchFixedItems } from "@/services/case.service"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"

export default function SystemSettingsPage() {
  const [bufferMinutes, setBufferMinutes] = useState<string>("");
  const [bufferLoading, setBufferLoading] = useState(true);
  const [bufferSaving, setBufferSaving] = useState(false);

  const [itemsLoading, setItemsLoading] = useState(true);
  const [itemsSaving, setItemsSaving] = useState(false);
  const [itemsError, setItemsError] = useState<string | null>(null);

  interface WakeItem {
    id: string
    name: string | null
    description: string | null
    unit: string | null
    stock: number
  }

  const [availableItems, setAvailableItems] = useState<WakeItem[]>([]);
  // Lookup map: item_detail_id -> {name, description}
  const [itemLookup, setItemLookup] = useState<Map<string, { name: string | null; description: string | null }>>(new Map());
  const [selectedItems, setSelectedItems] = useState<Array<{
    item_detail_id: string
    item_name: string | null
    unit: string | null
    quantity: number
  }>>([]);

  const BUFFER_KEY = "interment_buffer_minutes";
  const ITEMS_KEY = "predefined_dispatch_items";

  // Resolve item name for display: use stored name, fallback to lookup map, fallback to ID
  const resolveItemName = (itemDetailId: string, storedName: string | null): string => {
    if (storedName) return storedName;
    const lookup = itemLookup.get(itemDetailId);
    return lookup?.name ?? itemDetailId;
  };

  // Resolve item description for display
  const resolveItemDescription = (itemDetailId: string): string | null => {
    const lookup = itemLookup.get(itemDetailId);
    return lookup?.description ?? null;
  };

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const [buffer, itemsSetting] = await Promise.all([
          getSystemSetting(BUFFER_KEY),
          getSystemSetting(ITEMS_KEY),
        ]);

        if (!cancelled) {
          setBufferMinutes(buffer.value ?? "");

          // Parse predefined items from JSON
          const raw = itemsSetting.value ?? "";
          if (raw) {
            try {
              const parsed = JSON.parse(raw);
              if (Array.isArray(parsed)) {
                setSelectedItems(
                  parsed.map((p: any) => ({
                    item_detail_id: p.item_detail_id,
                    item_name: p.item_name ?? null,
                    unit: p.unit ?? null,
                    quantity: p.quantity ?? 1,
                  }))
                );
              }
            } catch {
              setSelectedItems([]);
            }
          }
        }
      } catch {
        if (!cancelled) {
          setBufferMinutes("");
          setSelectedItems([]);
        }
      } finally {
        if (!cancelled) {
          setBufferLoading(false);
        }
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    const loadAvailable = async () => {
      try {
        const data = await fetchFixedItems();
        setItemsError(null);

        // Build lookup map from all fixed items
        const lookup = new Map<string, { name: string | null; description: string | null }>();
        data.forEach((item) => {
          lookup.set(item.id, {
            name: item.name ?? null,
            description: item.description ?? null,
          });
        });
        setItemLookup(lookup);

        if (!cancelled) {
          const selectedIds = new Set(selectedItems.map((s) => s.item_detail_id));
          const available: WakeItem[] = data
            .filter((item) => !selectedIds.has(item.id))
            .map((item) => ({
              id: item.id,
              name: item.name,
              description: item.description,
              unit: item.unit,
              stock: item.stock,
            }));
          setAvailableItems(available);
        }
      } catch (error: unknown) {
        if (!cancelled) {
          setAvailableItems([]);
          const axiosError = error as {
            response?: { data?: { message?: string } };
          };
          const msg =
            axiosError.response?.data?.message ??
            "Failed to load available wake items.";
          setItemsError(msg);
          toast.error(msg);
        }
      } finally {
        if (!cancelled) setItemsLoading(false);
      }
    };

    void loadAvailable();

    return () => {
      cancelled = true;
    };
  }, [selectedItems]);

  const handleSaveBuffer = async (event: React.FormEvent) => {
    event.preventDefault();
    setBufferSaving(true);
    try {
      await updateSystemSetting(BUFFER_KEY, bufferMinutes);
      toast.success("Interment buffer updated.");
    } catch (error: unknown) {
      const axiosError = error as {
        response?: { data?: { message?: string } };
      };
      toast.error(
        axiosError.response?.data?.message ??
          "Failed to update interment buffer."
      );
    } finally {
      setBufferSaving(false);
    }
  };

  const addItem = (item: WakeItem) => {
    setSelectedItems((prev) => [
      ...prev,
      { item_detail_id: item.id, item_name: item.name, unit: item.unit, quantity: 1 },
    ]);
  };

  const removeItem = (itemDetailId: string) => {
    setSelectedItems((prev) => prev.filter((s) => s.item_detail_id !== itemDetailId));
  };

  const updateItemQuantity = (itemDetailId: string, quantity: number) => {
    setSelectedItems((prev) =>
      prev.map((s) =>
        s.item_detail_id === itemDetailId ? { ...s, quantity: Math.max(1, quantity) } : s
      )
    );
  };

  const handleSaveItems = async (event: React.FormEvent) => {
    event.preventDefault();
    setItemsSaving(true);
    try {
      const payload = selectedItems.map((s) => ({
        item_detail_id: s.item_detail_id,
        item_name: s.item_name,
        unit: s.unit,
        quantity: s.quantity,
      }));
      await updateSystemSetting(ITEMS_KEY, JSON.stringify(payload));
      toast.success("Predefined dispatch items updated.");
    } catch (error: unknown) {
      const axiosError = error as {
        response?: { data?: { message?: string } };
      };
      toast.error(
        axiosError.response?.data?.message ??
          "Failed to update predefined dispatch items."
      );
    } finally {
      setItemsSaving(false);
    }
  };

  return (
    <div className="container mx-auto p-6">
      <div className="relative overflow-hidden rounded-2xl border bg-gradient-to-br from-muted/60 via-background to-background p-6 sm:p-8">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-primary opacity-20 blur-3xl"
        />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-3">
            <div>
              <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
                System Settings
              </p>
              <h1 className="mt-1 flex items-center gap-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                <Save className={cn("h-7 w-7 text-primary sm:h-8 sm:w-8")} />
                System Settings
              </h1>
            </div>
            <p className="max-w-xl text-sm text-muted-foreground">
              Configure system-wide parameters that affect scheduling and
              operations across the platform.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={() => {
                setBufferMinutes("");
                setSelectedItems([]);
                window.location.reload();
              }}
              disabled={bufferLoading || itemsLoading}
              aria-label="Refresh settings"
            >
              <Save className={cn("h-4 w-4", bufferLoading && "animate-spin")} />
            </Button>
          </div>
        </div>
      </div>

      <div className="mt-8 max-w-4xl space-y-6">
        {/* Interment Assignment Buffer */}
        <form onSubmit={handleSaveBuffer} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Interment Assignment Buffer</CardTitle>
              <p className="text-sm text-muted-foreground">
                Minimum minutes between interments for the same driver or
                vehicle. When a driver or vehicle already has an interment
                scheduled within this window, assignment is blocked unless an
                override reason is provided.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="buffer-minutes">Buffer (minutes)</Label>
                <Input
                  id="buffer-minutes"
                  type="number"
                  min="0"
                  value={bufferMinutes}
                  onChange={(event) => setBufferMinutes(event.target.value)}
                  disabled={bufferLoading || bufferSaving}
                  className="w-[120px]"
                />
                <p className="text-xs text-muted-foreground">
                  Default: 60 minutes. Enter 0 to disable the buffer check.
                </p>
              </div>
            </CardContent>
          </Card>
          <div className="flex items-center gap-3">
            <Button
              type="submit"
              disabled={bufferSaving || bufferLoading || !bufferMinutes}
            >
              {bufferSaving ? "Saving…" : "Save Changes"}
            </Button>
            <Button
              variant="outline"
              type="button"
              onClick={() => setBufferMinutes("")}
              disabled={bufferSaving || bufferLoading}
            >
              Reset
            </Button>
          </div>
        </form>

        {/* Predefined Dispatch Items — Table */}
        <form onSubmit={handleSaveItems} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Predefined Dispatch Items</CardTitle>
              <p className="text-sm text-muted-foreground">
                Select which wake equipment items are automatically created as
                pending dispatch requests when a burial case is approved.
                Configure the quantity for each item below.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Available items */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="font-semibold">Available Wake Items</Label>
                    <Badge variant="secondary">{availableItems.length}</Badge>
                  </div>
                  {itemsLoading ? (
                    <div className="h-32 flex items-center justify-center text-muted-foreground">
                      Loading items…
                    </div>
                  ) : itemsError ? (
                    <div className="p-4 text-center text-sm text-destructive">
                      {itemsError}
                    </div>
                  ) : availableItems.length === 0 ? (
                    <div className="p-4 text-center text-sm text-muted-foreground">
                      No available wake items.
                    </div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Item</TableHead>
                          <TableHead className="text-right">Stock</TableHead>
                          <TableHead className="text-right">Action</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {availableItems.map((item) => (
                          <TableRow key={item.id}>
                            <TableCell>
                              <p className="font-medium text-foreground">
                                {item.name ?? item.id}
                              </p>
                              {item.description ? (
                                <p className="text-xs text-muted-foreground">
                                  {item.description}
                                </p>
                              ) : null}
                              <p className="text-xs text-muted-foreground">
                                {item.unit ?? "—"}
                              </p>
                            </TableCell>
                            <TableCell className="text-right text-muted-foreground">
                              {item.stock}
                            </TableCell>
                            <TableCell className="text-right">
                              <Button
                                size="sm"
                                onClick={() => addItem(item)}
                              >
                                <Plus className="h-3 w-3" /> Add
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </div>

                {/* Selected items */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="font-semibold">Selected Dispatch Items</Label>
                    <Badge variant="secondary">{selectedItems.length}</Badge>
                  </div>
                  {selectedItems.length === 0 ? (
                    <div className="p-4 text-center text-sm text-muted-foreground">
                      No items selected. Add wake items from the left to have
                      them auto-created as pending dispatch requests on case
                      approval.
                    </div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Item</TableHead>
                          <TableHead className="text-right">Qty</TableHead>
                          <TableHead className="text-right">Unit</TableHead>
                          <TableHead className="text-right">Action</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {selectedItems.map((item) => (
                          <TableRow key={item.item_detail_id}>
                            <TableCell>
                              <p className="font-medium text-foreground">
                                {resolveItemName(item.item_detail_id, item.item_name)}
                              </p>
                              {resolveItemDescription(item.item_detail_id) ? (
                                <p className="text-xs text-muted-foreground">
                                  {resolveItemDescription(item.item_detail_id)}
                                </p>
                              ) : null}
                              <p className="text-xs text-muted-foreground truncate max-w-[200px]">
                                {item.item_detail_id}
                              </p>
                            </TableCell>
                            <TableCell className="text-right">
                              <Input
                                type="number"
                                min="1"
                                value={item.quantity}
                                onChange={(event) =>
                                  updateItemQuantity(
                                    item.item_detail_id,
                                    Number(event.target.value)
                                  )
                                }
                                className="w-[80px] text-right input-sm"
                              />
                            </TableCell>
                            <TableCell className="text-right text-muted-foreground">
                              {item.unit ?? "—"}
                            </TableCell>
                            <TableCell className="text-right">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => removeItem(item.item_detail_id)}
                              >
                                <Trash2 className="h-3 w-3" /> Remove
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </div>
              </div>

              <p className="text-xs text-muted-foreground">
                Leave empty to use all wake items (is_wake_item = true) as the
                predefined dispatch list.
              </p>
            </CardContent>
          </Card>
          <div className="flex items-center gap-3">
            <Button
              type="submit"
              disabled={itemsSaving || itemsLoading}
            >
              {itemsSaving ? "Saving…" : "Save Changes"}
            </Button>
            <Button
              variant="outline"
              type="button"
              onClick={() => {
                setSelectedItems([]);
              }}
              disabled={itemsSaving || itemsLoading}
            >
              Reset
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
