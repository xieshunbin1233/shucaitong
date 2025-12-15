
export enum RecordStatus {
  UNPRICED = 'UNPRICED',
  PRICED = 'PRICED',
  SETTLED = 'SETTLED', // Used for completed records
  PAYMENT = 'PAYMENT', // New: Specifically for farmer payouts
}

// Changed to number for 5-star rating
export type QualityGrade = 1 | 2 | 3 | 4 | 5;

export interface Farmer {
  id: string;
  name: string;
  phone: string;
  balance: number;
  isDeleted?: boolean; // For soft delete
}

export interface Product {
  id: string;
  name: string;
  defaultTareWeight: number;
}

export interface TarePreset {
  id: string;
  name: string;
  weight: number;
}

export interface ProcurementRecord {
  id: string;
  farmerId: string;
  productId: string; // Empty string for Payments
  grossWeight: number;
  tareWeight: number;
  netWeight: number;
  qualityGrade: QualityGrade | null; // Null for Payments
  unitPrice: number | null;
  totalPrice: number; // Positive for procurement cost, Negative for payment/settlement
  status: RecordStatus;
  createdAt: number; // Timestamp
  notes: string;
}

export interface AuditLog {
  id: string;
  recordId: string;
  fieldChanged: string;
  oldValue: string;
  newValue: string;
  changeReason: string;
  timestamp: number;
}

export interface GroupedPricingItem {
  productId: string;
  qualityGrade: QualityGrade;
  totalNetWeight: number;
  recordCount: number;
  records: ProcurementRecord[];
  farmers: { id: string; name: string; count: number }[]; // Updated: Detailed farmer info with counts
}

export interface ReportStats {
  totalNetWeight: number;
  pricedWeight: number;
  unpricedWeight: number;
  totalProcurementCost: number; // Total value of goods bought
  totalSettledAmount: number; // Total cash paid out
}
