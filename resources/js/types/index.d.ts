export type UserRole = 'admin' | 'staff';
export type TransactionType = 'in' | 'out' | 'adjustment' | 'expired';
export type FacilityType = 'puskesmas' | 'klinik_kb' | 'bpm' | 'rumah_sakit' | 'gudang_cabang';
export type ContraceptiveUnit = 'strip' | 'vial' | 'pcs' | 'set' | 'box';

export interface AuthUser {
    id: number;
    name: string;
    email: string;
    role: UserRole;
    role_label: string;
}

export interface Toast {
    type: 'success' | 'error';
    message: string;
}

export interface SharedProps {
    appName: string;
    auth: { user: AuthUser | null };
    alerts: { expiring: number } | null;
}

export interface Option<TValue extends string = string> {
    value: TValue;
    label: string;
}

export interface PaginationLink {
    url: string | null;
    label: string;
    page: number | null;
    active: boolean;
}

export interface Paginated<T> {
    data: T[];
    links: { first: string | null; last: string | null; prev: string | null; next: string | null };
    meta: {
        current_page: number;
        from: number | null;
        last_page: number;
        links: PaginationLink[];
        path: string;
        per_page: number;
        to: number | null;
        total: number;
    };
}

export interface User {
    id: number;
    name: string;
    email: string;
    role: UserRole;
    role_label: string;
    transactions_count?: number;
    created_at: string | null;
}

export interface Category {
    id: number;
    name: string;
    description: string | null;
    contraceptives_count?: number;
}

export interface Contraceptive {
    id: number;
    category_id: number;
    category?: Category;
    code: string;
    name: string;
    brand: string | null;
    unit: ContraceptiveUnit;
    unit_label: string;
    min_stock: number;
    description: string | null;
    total_stock?: number;
    usable_stock?: number;
}

export interface ContraceptiveBatch {
    id: number;
    contraceptive_id: number;
    contraceptive?: Contraceptive;
    batch_number: string;
    expired_date: string;
    days_to_expiry: number;
    initial_qty: number;
    current_qty: number;
    unit_price: number;
}

export interface Facility {
    id: number;
    code: string;
    name: string;
    type: FacilityType;
    type_label: string;
    address: string | null;
    pic_name: string | null;
    phone: string | null;
    transactions_count?: number;
}

export interface StockTransactionItem {
    id: number;
    quantity: number;
    notes: string | null;
    batch?: ContraceptiveBatch;
}

export interface StockTransaction {
    id: number;
    reference_number: string;
    type: TransactionType;
    type_label: string;
    source: string | null;
    document_number: string | null;
    transaction_date: string;
    notes: string | null;
    facility?: Facility | null;
    user?: User;
    items?: StockTransactionItem[];
    items_count?: number;
    total_quantity?: number;
    created_at: string | null;
}

/** Compact item option used by transaction forms. */
export interface ContraceptiveOption {
    id: number;
    code: string;
    name: string;
    unit: string;
    usable_stock: number;
}

export interface CategoryOption {
    id: number;
    name: string;
}

export interface FacilityOption {
    id: number;
    code: string;
    name: string;
}

export interface FefoAllocation {
    batch: ContraceptiveBatch;
    quantity: number;
}

export interface FefoPreview {
    available: number;
    shortage: number;
    allocations: FefoAllocation[];
}

export interface CategoryStock {
    id: number;
    name: string;
    total_stock: number;
    item_count: number;
}

export interface MonthlyFlow {
    month: string;
    label: string;
    in: number;
    out: number;
    disposed: number;
}

export interface StockCardRow {
    date: string;
    reference_number: string;
    type: TransactionType;
    type_label: string;
    description: string;
    batch_number: string;
    expired_date: string;
    in: number;
    out: number;
    balance: number;
}

export interface StockCardReport {
    opening_balance: number;
    closing_balance: number;
    total_in: number;
    total_out: number;
    rows: StockCardRow[];
}

export interface MutationRow {
    contraceptive_id: number;
    code: string;
    name: string;
    category: string;
    unit: string;
    opening: number;
    received: number;
    distributed: number;
    disposed: number;
    adjusted: number;
    closing: number;
}

declare module '@inertiajs/core' {
    export interface InertiaConfig {
        sharedPageProps: SharedProps;
        flashDataType: { toast?: Toast };
    }
}

export interface UpdateVersion {
    hash: string;
    short_hash: string;
    subject: string;
    date: string;
    branch: string;
}

export interface UpdateRequirement {
    key: string;
    label: string;
    ok: boolean;
    detail: string;
}

export interface UpdateCommit {
    hash: string;
    subject: string;
    author: string;
    date: string;
}

export interface UpdateCheck {
    branch: string;
    behind: number;
    commits: UpdateCommit[];
}

export type UpdateState = 'idle' | 'queued' | 'running' | 'success' | 'failed';
export type UpdateStepStatus = 'pending' | 'running' | 'done' | 'failed' | 'skipped';

export interface UpdateStep {
    key: string;
    label: string;
    status: UpdateStepStatus;
    output: string | null;
}

export interface UpdateStatus {
    state: UpdateState;
    started_at: string | null;
    finished_at: string | null;
    from: string | null;
    to: string | null;
    error: string | null;
    backup: string | null;
    steps: UpdateStep[];
}
