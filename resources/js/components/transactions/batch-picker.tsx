import { LoaderCircle, Plus } from 'lucide-react';
import { useState } from 'react';

import { SearchInput } from '@/components/search-input';
import { ExpiryBadge } from '@/components/status-badges';
import { Button } from '@/components/ui/button';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useJson } from '@/hooks/use-json';
import { routes, withQuery } from '@/lib/routes';
import { formatDate, formatNumber } from '@/lib/utils';
import type { ContraceptiveBatch } from '@/types';

interface BatchPickerProps {
    selectedIds: number[];
    onSelect: (batch: ContraceptiveBatch) => void;
    expiredOnly?: boolean;
}

/** Search in-stock batches and add them to an opname or disposal form. */
export function BatchPicker({ selectedIds, onSelect, expiredOnly = false }: BatchPickerProps) {
    const [search, setSearch] = useState('');
    const debouncedSearch = useDebouncedValue(search, 300);
    const { data, loading, error } = useJson<ContraceptiveBatch[]>(withQuery(routes.batches.lookup, { search: debouncedSearch, expired_only: expiredOnly }));
    const available = (data ?? []).filter((batch) => !selectedIds.includes(batch.id));

    return (
        <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
                <SearchInput value={search} onChange={setSearch} placeholder="Cari no. batch atau nama ALOKON…" className="sm:w-full" />
                {loading && <LoaderCircle className="size-4 animate-spin text-muted-foreground" />}
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <ul className="flex max-h-72 flex-col divide-y overflow-y-auto rounded-md border">
                {available.length === 0 && !loading ? (
                    <li className="px-3 py-6 text-center text-sm text-muted-foreground">Tidak ada batch berstok yang cocok.</li>
                ) : (
                    available.map((batch) => (
                        <li key={batch.id} className="flex items-center justify-between gap-3 px-3 py-2">
                            <div className="min-w-0">
                                <p className="truncate text-sm font-medium">{batch.contraceptive?.name}</p>
                                <p className="text-xs text-muted-foreground">
                                    <span className="font-mono">{batch.batch_number}</span> · ED {formatDate(batch.expired_date)} · sisa {formatNumber(batch.current_qty)} {batch.contraceptive?.unit_label}
                                </p>
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                                <ExpiryBadge days={batch.days_to_expiry} />
                                <Button type="button" size="sm" variant="outline" onClick={() => onSelect(batch)}>
                                    <Plus /> Tambah
                                </Button>
                            </div>
                        </li>
                    ))
                )}
            </ul>
        </div>
    );
}
