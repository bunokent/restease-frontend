import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

export interface StatusTab {
    value: string;
    label: string;
}

interface Props {
    tabs: StatusTab[];
    value: string;
    onValueChange: (value: string) => void;
}

/**
 * Horizontal status filter tabs used by admin request-processing pages. Matches
 * the purchase orders tab strip: a wrapping row of triggers with a small dot on
 * the active tab.
 */
export default function StatusTabs({ tabs, value, onValueChange }: Props) {
    return (
        <Tabs value={value} onValueChange={onValueChange} className="w-full">
            <TabsList className="mb-2 h-auto flex-wrap justify-start gap-1">
                {tabs.map((tab) => (
                    <TabsTrigger
                        key={tab.value}
                        value={tab.value}
                        className="flex flex-none items-center gap-2 px-5 py-2.5"
                    >
                        {tab.label}
                        {tab.value === value && (
                            <span
                                aria-hidden
                                className="h-2 w-2 rounded-full bg-blue-500"
                            />
                        )}
                    </TabsTrigger>
                ))}
            </TabsList>
        </Tabs>
    );
}
