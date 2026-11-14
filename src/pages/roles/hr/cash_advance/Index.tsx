import { type ComponentProps, useEffect, useMemo, useState } from "react";
import { Banknote, CheckCircle2, Clock, Wallet } from "lucide-react";

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { fetchHRCashAdvances } from "@/services/requisition.service";
import CashAdvanceTable from "@/components/hr/cash_advance/CashAdvanceTable";

const PAGE_SIZE = 10;

interface CashAdvanceMeta {
    current_page?: number;
    last_page?: number;
    total?: number;
    stats?: { all?: number; ongoing?: number; paid?: number };
}

export default function HRCashAdvanceIndex() {
    const [activeTab, setActiveTab] = useState<"all" | "ongoing" | "paid">("ongoing");
    const [search, setSearch] = useState("");
    const [query, setQuery] = useState("");
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [data, setData] = useState<ComponentProps<typeof CashAdvanceTable>["data"]>([]);
    const [meta, setMeta] = useState<CashAdvanceMeta | null>(null);

    useEffect(() => {
        const timer = setTimeout(() => {
            setQuery(search.trim());
            setPage(1);
        }, 350);
        return () => clearTimeout(timer);
    }, [search]);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/immutability
        load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeTab, query, page]);

    async function load() {
        setLoading(true);
        try {
            const res = await fetchHRCashAdvances({
                status: activeTab,
                search: query || undefined,
                page,
                per_page: PAGE_SIZE,
            });
            setData(res.data || []);
            setMeta(res);
        } catch (error) {
            console.error(error);
            setData([]);
            setMeta(null);
        } finally {
            setLoading(false);
        }
    }

    const stats = useMemo(
        () => ({
            all: meta?.stats?.all ?? 0,
            ongoing: meta?.stats?.ongoing ?? 0,
            paid: meta?.stats?.paid ?? 0,
        }),
        [meta]
    );

    return (
        <div className="flex flex-col h-full">
            <div className="flex items-center justify-between border-b px-6 py-4">
                <div className="flex items-center gap-3">
                    <Wallet className="h-6 w-6 text-primary" />
                    <div>
                        <h1 className="text-2xl font-semibold">Cash Advances</h1>
                        <p className="text-sm text-muted-foreground">
                            Track released cash advances by payment status
                        </p>
                    </div>
                </div>
            </div>

            <div className="px-6 py-4 space-y-4">
                <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "all" | "ongoing" | "paid")}>
                    <TabsList>
                        <TabsTrigger value="all" className="gap-2">
                            <Banknote className="h-4 w-4" />
                            All ({stats.all})
                        </TabsTrigger>
                        <TabsTrigger value="ongoing" className="gap-2">
                            <Clock className="h-4 w-4" />
                            Ongoing ({stats.ongoing})
                        </TabsTrigger>
                        <TabsTrigger value="paid" className="gap-2">
                            <CheckCircle2 className="h-4 w-4" />
                            Paid ({stats.paid})
                        </TabsTrigger>
                    </TabsList>
                </Tabs>

                <CashAdvanceTable
                    data={data}
                    loading={loading}
                    page={meta?.current_page || page}
                    lastPage={meta?.last_page || 1}
                    total={meta?.total || 0}
                    onPageChange={setPage}
                    search={search}
                    onSearchChange={setSearch}
                    onSearchSubmit={() => setQuery(search.trim())}
                />
            </div>
        </div>
    );
}
