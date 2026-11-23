import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Save } from "lucide-react"
import { getSystemSetting, updateSystemSetting } from "@/services/case.service"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

export default function SystemSettingsPage() {
  const [bufferMinutes, setBufferMinutes] = useState<string>("");
  const [bufferLoading, setBufferLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const BUFFER_KEY = "interment_buffer_minutes";

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const setting = await getSystemSetting(BUFFER_KEY);
        if (!cancelled) setBufferMinutes(setting.value ?? "");
      } catch {
        if (!cancelled) setBufferMinutes("");
      } finally {
        if (!cancelled) setBufferLoading(false);
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, []);

  const refreshBuffer = async () => {
    try {
      const setting = await getSystemSetting(BUFFER_KEY);
      setBufferMinutes(setting.value ?? "");
    } catch {
      setBufferMinutes("");
    } finally {
      setBufferLoading(false);
    }
  };

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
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
      setSaving(false);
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
              onClick={() => void refreshBuffer()}
              disabled={bufferLoading}
              aria-label="Refresh settings"
            >
              <Save className={cn("h-4 w-4", bufferLoading && "animate-spin")} />
            </Button>
          </div>
        </div>
      </div>

      <form onSubmit={handleSave} className="mt-8 max-w-2xl space-y-6">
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
                disabled={bufferLoading || saving}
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
            disabled={saving || bufferLoading || !bufferMinutes}
          >
            {saving ? "Saving…" : "Save Changes"}
          </Button>
          <Button
            variant="outline"
            type="button"
            onClick={() => {
              setBufferMinutes("");
              void refreshBuffer();
            }}
            disabled={saving || bufferLoading}
          >
            Reset
          </Button>
        </div>
      </form>
    </div>
  );
}
