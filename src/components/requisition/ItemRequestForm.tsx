import { useEffect, useState } from "react";
import { CalendarIcon, Loader2 } from "lucide-react";

import {
    createRequest,
    fetchItems,
} from "@/services/requisition.service";

import type {
    Item,
    CreateRequest,
} from "@/types/requisition.type";

import { toast } from "sonner";
import type { AxiosError } from "axios";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

import { useAuth } from "@/contexts/AuthContext";

type RequestItem = {
    item_id: string;
    otherItem: string;
    quantity: string;
    neededAt: string;
    reason: string;
};

export default function RequestForm() {

    useEffect(() => {
        getItems();
    }, []);

    async function getItems() {
        try {
            const response = await fetchItems();

            setItems(response.data);
        } catch (error) {
            console.error(error);
        }
    }

    const { user } = useAuth();

    const [items, setItems] = useState<Item[]>([]);

    const [loading, setLoading] = useState(false);

    const [errors, setErrors] = useState<
        Record<string, string[]> | null
    >(null);

    async function handleSubmit(
        e: React.FormEvent<HTMLFormElement>
    ) {
        e.preventDefault();

        setLoading(true);

        const payload: CreateRequest = {
            user_id: user!.id,
            status: "pending",

            items: requestItems.map((item) => ({
                item_id: item.item_id,
                quantity: Number(item.quantity),
                status: "pending",
                reason: item.reason,
                needed_at: item.neededAt || null,
            })),
        };

        try {
            const response = await createRequest(payload);

            toast.success(response.message);

            setErrors(null);

            setRequestItems([emptyItem]);
        } catch (error) {
            const axiosError = error as AxiosError;

            if (axiosError.status === 422) {
                // @ts-expect-error
                setErrors(axiosError.response?.data.errors);
            } else {
                // @ts-expect-error
                toast.error(axiosError.response?.data.message);
            }
        } finally {
            setLoading(false);
        }
    }


    const emptyItem: RequestItem = {
        item_id: "",
        otherItem: "",
        reason: "",
        quantity: "",
        neededAt: "",
    };

    const [requestItems, setRequestItems] = useState([emptyItem]);

    const updateItem = (
        index: number,
        field: keyof typeof emptyItem,
        value: string
    ) => {
        setRequestItems((prev) =>
            prev.map((item, i) =>
                i === index
                    ? { ...item, [field]: value }
                    : item
            )
        );
    };

    const addItem = () => {
        setRequestItems((prev) => [
            ...prev,
            { ...emptyItem },
        ]);
    };

    const removeItem = (index: number) => {
        setRequestItems((prev) =>
            prev.filter((_, i) => i !== index)
        );
    };

    const availableItems = (currentIndex: number) => {
        const selectedItemIds = requestItems
            .filter((_, index) => index !== currentIndex)
            .map((item) => item.item_id);

        return items.filter(
            (item) => !selectedItemIds.includes(item.id)
        );
    };

    return (
        <div className="mx-auto max-w-md p-4 pb-24">
            <div className="mb-6">
                <h1 className="text-2xl font-bold">
                    Item Request
                </h1>
                <p className="text-sm text-muted-foreground">
                    Fill in the details below to submit your request.
                </p>
            </div>

            <form onSubmit={handleSubmit}>
                {requestItems.map((requestItem, index) => (
                    <Card key={index} className="mb-4">
                        <CardContent className="space-y-5 pt-6">
                            <div className="flex items-center justify-between">
                                <h3 className="font-semibold">
                                    Item #{index + 1}
                                </h3>

                                {requestItems.length > 1 && (
                                    <Button
                                        type="button"
                                        variant="destructive"
                                        size="sm"
                                        onClick={() => removeItem(index)}
                                    >
                                        Remove
                                    </Button>
                                )}
                            </div>

                            {/* Item */}
                            <div className="space-y-2">
                                <Label>Item</Label>

                                <Select
                                    value={requestItem.item_id}
                                    onValueChange={(value) =>
                                        updateItem(index, "item_id", value ?? "")
                                    }
                                >
                                    <SelectTrigger className="w-full">
                                        <SelectValue>
                                            {requestItem.item_id
                                                ? items.find(
                                                    (item) => item.id === requestItem.item_id
                                                )?.name ??
                                                (requestItem.item_id === "others"
                                                    ? "Others"
                                                    : "")
                                                : "Select an item"}
                                        </SelectValue>
                                    </SelectTrigger>

                                    <SelectContent>
                                        {availableItems(index).map((item) => (
                                            <SelectItem
                                                key={item.id}
                                                value={item.id}
                                                label={item.name}
                                            >
                                                {item.name}
                                            </SelectItem>
                                        ))}

                                        <SelectItem value="others">
                                            Others
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                                {errors?.[`items.${index}.item_id`] && (
                                    <p className="text-sm text-destructive">
                                        {errors[`items.${index}.item_id`][0]}
                                    </p>
                                )}
                            </div>

                            {requestItem.item_id === "others" && (
                                <div className="space-y-2">
                                    <Label>Specify Item</Label>

                                    <Input
                                        placeholder="Enter item name"
                                        value={requestItem.otherItem}
                                        onChange={(e) =>
                                            updateItem(
                                                index,
                                                "otherItem",
                                                e.target.value
                                            )
                                        }
                                    />
                                </div>
                            )}

                            {/* Quantity */}
                            <div className="space-y-2">
                                <Label>Quantity</Label>

                                <Input
                                    type="number"
                                    min={1}
                                    step={1}
                                    placeholder="Enter quantity"
                                    value={requestItem.quantity}
                                    onChange={(e) =>
                                        updateItem(
                                            index,
                                            "quantity",
                                            e.target.value
                                        )
                                    }
                                />
                                {errors?.[`items.${index}.quantity`] && (
                                    <p className="text-sm text-destructive">
                                        {errors[`items.${index}.quantity`][0]}
                                    </p>
                                )}
                            </div>

                            {/* Reason */}
                            <div className="space-y-2">
                                <Label>Reason</Label>

                                <Textarea
                                    placeholder="Why do you need this item?"
                                    value={requestItem.reason}
                                    onChange={(e) =>
                                        updateItem(
                                            index,
                                            "reason",
                                            e.target.value
                                        )
                                    }
                                />

                                {errors?.[`items.${index}.reason`] && (
                                    <p className="text-sm text-destructive">
                                        {errors[`items.${index}.reason`][0]}
                                    </p>
                                )}
                            </div>

                            {/* Needed Date */}
                            <div className="space-y-2">
                                <Label>Needed Date</Label>

                                <div className="relative">
                                    <CalendarIcon className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />

                                    <Input
                                        type="date"
                                        className="pl-10"
                                        value={requestItem.neededAt}
                                        onChange={(e) =>
                                            updateItem(
                                                index,
                                                "neededAt",
                                                e.target.value
                                            )
                                        }
                                    />
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                ))}

                <Button
                    type="button"
                    variant="outline"
                    className="mb-6 w-full"
                    onClick={addItem}
                    disabled={loading}
                >
                    + Add Another Item
                </Button>

                {/* Sticky Submit Button */}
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
                            Submit Item Request
                        </Button>
                    </div>
                </div>
            </form>
        </div>
    );
}