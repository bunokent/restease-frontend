import { useState } from "react";
import { CalendarIcon, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

export default function JobRequestForm() {
    const [loading, setLoading] = useState(false);

    const [form, setForm] = useState({
        title: "",
        category: "",
        priority: "medium",
        location: "",
        preferredDate: "",
        description: "",
    });

    function updateField(
        field: keyof typeof form,
        value: string
    ) {
        setForm((prev) => ({
            ...prev,
            [field]: value,
        }));
    }

    async function handleSubmit(
        e: React.FormEvent<HTMLFormElement>
    ) {
        e.preventDefault();

        setLoading(true);

        // TODO:
        // call createJobRequest()

        setTimeout(() => {
            setLoading(false);
        }, 1000);
    }

    return (
        <div className="mx-auto max-w-md p-4 pb-24">
            <div className="mb-6">
                <h1 className="text-2xl font-bold">
                    Job Request
                </h1>

                <p className="text-sm text-muted-foreground">
                    Submit a maintenance or service request.
                </p>
            </div>

            <form onSubmit={handleSubmit}>
                <Card>
                    <CardContent className="space-y-5 pt-6">

                        <div className="space-y-2">
                            <Label>Job Title</Label>

                            <Input
                                placeholder="e.g. Repair Air Conditioner"
                                value={form.title}
                                onChange={(e) =>
                                    updateField(
                                        "title",
                                        e.target.value
                                    )
                                }
                            />
                        </div>

                        <div className="space-y-2">
                            <Label>Category</Label>

                            <Select
                                value={form.category}
                                onValueChange={(value) =>
                                    updateField("category", value ?? "")
                                }
                            >
                                <SelectTrigger className="w-full">
                                    <SelectValue placeholder="Select category" />
                                </SelectTrigger>

                                <SelectContent>
                                    <SelectItem value="electrical">
                                        Electrical
                                    </SelectItem>

                                    <SelectItem value="plumbing">
                                        Plumbing
                                    </SelectItem>

                                    <SelectItem value="carpentry">
                                        Carpentry
                                    </SelectItem>

                                    <SelectItem value="cleaning">
                                        Cleaning
                                    </SelectItem>

                                    <SelectItem value="network">
                                        Network / IT
                                    </SelectItem>

                                    <SelectItem value="others">
                                        Others
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label>Priority</Label>

                            <Select
                                value={form.priority}
                                onValueChange={(value) =>
                                    updateField("priority", value ?? "")
                                }
                            >
                                <SelectTrigger className="w-full">
                                    <SelectValue />
                                </SelectTrigger>

                                <SelectContent>
                                    <SelectItem value="low">
                                        Low
                                    </SelectItem>

                                    <SelectItem value="medium">
                                        Medium
                                    </SelectItem>

                                    <SelectItem value="high">
                                        High
                                    </SelectItem>

                                    <SelectItem value="urgent">
                                        Urgent
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label>Location</Label>

                            <Input
                                placeholder="Building / Office"
                                value={form.location}
                                onChange={(e) =>
                                    updateField(
                                        "location",
                                        e.target.value
                                    )
                                }
                            />
                        </div>

                        <div className="space-y-2">
                            <Label>Preferred Date</Label>

                            <div className="relative">
                                <CalendarIcon className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />

                                <Input
                                    type="date"
                                    className="pl-10"
                                    value={form.preferredDate}
                                    onChange={(e) =>
                                        updateField(
                                            "preferredDate",
                                            e.target.value
                                        )
                                    }
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label>Description</Label>

                            <Textarea
                                rows={5}
                                placeholder="Describe the work that needs to be done..."
                                value={form.description}
                                onChange={(e) =>
                                    updateField(
                                        "description",
                                        e.target.value
                                    )
                                }
                            />
                        </div>

                    </CardContent>
                </Card>

                <div className="fixed bottom-16 left-0 right-0 border-t bg-background p-4">
                    <div className="mx-auto max-w-md">
                        <Button
                            type="submit"
                            className="w-full"
                            disabled={loading}
                        >
                            {loading && (
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            )}

                            Submit Job Request
                        </Button>
                    </div>
                </div>
            </form>
        </div>
    );
}