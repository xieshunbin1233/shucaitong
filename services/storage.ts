import { AuditLog, Farmer, ProcurementRecord, Product, RecordStatus, QualityGrade, TarePreset, ReportStats } from '../types';

const STORAGE_KEYS = {
  FARMERS: 'vw_farmers',
  PRODUCTS: 'vw_products',
  RECORDS: 'vw_records',
  AUDIT: 'vw_audit_logs',
  TARE_PRESETS: 'vw_tare_presets',
};

// --- Initial Seed Data ---

// Reset balances to 0 for the seed, as we have a lot of history records.
// In a real app, we might calculate this from the ledger, but for seed data, 
// we'll assume some settlements happened or just start clean + debt.
const INITIAL_FARMERS: Farmer[] = [
  { id: 'f1', name: '张三 (老张)', phone: '138-0000-0001', balance: 0, isDeleted: false },
  { id: 'f2', name: '李四嫂', phone: '138-0000-0002', balance: 0, isDeleted: false },
  { id: 'f3', name: '王五', phone: '138-0000-0003', balance: 0, isDeleted: false },
  { id: 'f4', name: '赵六 (大户)', phone: '139-8888-9999', balance: 0, isDeleted: false },
  { id: 'f5', name: '钱七', phone: '136-1234-5678', balance: 0, isDeleted: false },
];

const INITIAL_PRODUCTS: Product[] = [
  { id: 'p1', name: '西红柿', defaultTareWeight: 2.5 },
  { id: 'p2', name: '土豆', defaultTareWeight: 1.0 },
  { id: 'p3', name: '洋葱', defaultTareWeight: 1.0 },
  { id: 'p4', name: '大白菜', defaultTareWeight: 0.5 },
  { id: 'p5', name: '青椒', defaultTareWeight: 1.5 },
  { id: 'p6', name: '黄瓜', defaultTareWeight: 2.0 },
  { id: 'p7', name: '茄子', defaultTareWeight: 2.0 },
];

const INITIAL_TARE_PRESETS: TarePreset[] = [
  { id: 't1', name: '大红框', weight: 2.5 },
  { id: 't2', name: '黑框', weight: 1.8 },
  { id: 't3', name: '网袋', weight: 0.2 },
  { id: 't4', name: '透明袋', weight: 0.1 },
  { id: 't5', name: '绿篮', weight: 1.2 },
];

// --- Data Generator ---

const generateSeedRecords = (): ProcurementRecord[] => {
  const records: ProcurementRecord[] = [];
  const now = new Date();
  
  // Price mapping for realistic mock data
  const basePrices: Record<string, number> = {
    'p1': 2.5, // Tomato
    'p2': 1.2, // Potato
    'p3': 0.8, // Onion
    'p4': 0.5, // Cabbage
    'p5': 3.0, // Pepper
    'p6': 1.8, // Cucumber
    'p7': 2.2  // Eggplant
  };

  // Loop: Last 7 days (0 = Today, 6 = 7 days ago)
  for (let day = 0; day < 7; day++) {
    const date = new Date(now);
    date.setDate(date.getDate() - day);
    
    // Determine if this day's records should be mostly priced or unpriced
    // Day 0 (Today) = Mostly UNPRICED for demo
    // Day 1-6 = PRICED (History)
    const isToday = day === 0;

    // Loop: Every Farmer
    INITIAL_FARMERS.forEach((farmer, fIdx) => {
      // Loop: Every Product
      INITIAL_PRODUCTS.forEach((product, pIdx) => {
        
        // Randomize time within the work day (08:00 - 18:00)
        const hour = 8 + Math.floor(Math.random() * 10);
        const minute = Math.floor(Math.random() * 60);
        const timestamp = new Date(date).setHours(hour, minute, 0, 0);

        // Generate ID
        const id = `mock_r_${day}_${fIdx}_${pIdx}`;

        // Weights
        const tare = product.defaultTareWeight;
        // Random net weight between 20kg and 150kg
        const net = 20 + Math.floor(Math.random() * 130);
        const gross = parseFloat((net + tare).toFixed(2));

        // Quality (skewed towards 4 and 5 stars)
        const grade = (Math.random() > 0.3 ? (Math.random() > 0.6 ? 5 : 4) : 3) as QualityGrade;

        // Status & Price Logic
        let status = RecordStatus.PRICED;
        let unitPrice: number | null = null;
        let totalPrice = 0;
        let notes = '';

        if (isToday) {
           // 80% chance today's records are unpriced (for demoing batch pricing)
           status = Math.random() > 0.2 ? RecordStatus.UNPRICED : RecordStatus.PRICED;
           notes = '今日新货';
        }

        if (status === RecordStatus.PRICED) {
            // Fluctuate price slightly by day and random factor
            const base = basePrices[product.id] || 1.0;
            // +/- 10% variance
            const variance = (Math.random() * 0.2) - 0.1; 
            unitPrice = parseFloat((base + variance).toFixed(2));
            totalPrice = parseFloat((net * unitPrice).toFixed(2));
        }

        records.push({
            id,
            farmerId: farmer.id,
            productId: product.id,
            grossWeight: gross,
            tareWeight: tare,
            netWeight: net,
            qualityGrade: grade,
            unitPrice,
            totalPrice,
            status,
            createdAt: timestamp,
            notes
        });
      });
    });
  }

  // Add a few "Payment" records in the past to simulate cash flow
  // Simulating payments on Day 2 and Day 5
  [2, 5].forEach((dayOffset, idx) => {
     const date = new Date(now);
     date.setDate(date.getDate() - dayOffset);
     const timestamp = date.setHours(19, 0, 0, 0); // Evening settlement

     // Pay random farmers
     INITIAL_FARMERS.slice(0, 3).forEach((f, fIdx) => {
         records.push({
             id: `mock_pay_${dayOffset}_${fIdx}`,
             farmerId: f.id,
             productId: '',
             grossWeight: 0,
             tareWeight: 0,
             netWeight: 0,
             qualityGrade: null,
             unitPrice: null,
             totalPrice: -2000, // Paid 2000
             status: RecordStatus.PAYMENT,
             createdAt: timestamp,
             notes: '现金结款'
         });
     });
  });

  // Sort by time descending
  return records.sort((a, b) => b.createdAt - a.createdAt);
};

const INITIAL_RECORDS: ProcurementRecord[] = generateSeedRecords();

export class StorageService {
  private static get<T>(key: string, defaultVal: T): T {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultVal;
  }

  private static set<T>(key: string, value: T): void {
    localStorage.setItem(key, JSON.stringify(value));
  }

  // --- Farmers ---
  static getFarmers(includeDeleted = false): Farmer[] {
    const farmers = this.get<Farmer[]>(STORAGE_KEYS.FARMERS, []);
    if (farmers.length === 0) {
      this.set(STORAGE_KEYS.FARMERS, INITIAL_FARMERS);
      return INITIAL_FARMERS.filter(f => includeDeleted || !f.isDeleted);
    }
    return farmers.filter(f => includeDeleted || !f.isDeleted);
  }

  static addFarmer(name: string, phone: string): void {
    const farmers = this.get<Farmer[]>(STORAGE_KEYS.FARMERS, []);
    farmers.push({
      id: crypto.randomUUID(),
      name,
      phone,
      balance: 0,
      isDeleted: false
    });
    this.set(STORAGE_KEYS.FARMERS, farmers);
  }

  static updateFarmerBalance(id: string, amountChange: number, reason: string): void {
    const farmers = this.get<Farmer[]>(STORAGE_KEYS.FARMERS, []);
    const index = farmers.findIndex(f => f.id === id);
    
    if (index !== -1) {
      const oldBalance = farmers[index].balance;
      farmers[index].balance += amountChange;
      this.set(STORAGE_KEYS.FARMERS, farmers);
      
      // Log Audit
      this.addAuditLog({
        id: crypto.randomUUID(),
        recordId: id,
        fieldChanged: 'balance',
        oldValue: oldBalance.toFixed(2),
        newValue: farmers[index].balance.toFixed(2),
        changeReason: reason,
        timestamp: Date.now()
      });

      // NEW: Record the payment explicitly if it's a negative balance change (payment) 
      // AND it's not coming from a batch pricing update (which just updates balance debt).
      // Here we assume this method is called by "Settle" button (cash payment).
      if (reason === '现金结算') {
        const paymentRecord: ProcurementRecord = {
          id: crypto.randomUUID(),
          farmerId: id,
          productId: '', // System record
          grossWeight: 0,
          tareWeight: 0,
          netWeight: 0,
          qualityGrade: null,
          unitPrice: null,
          totalPrice: amountChange, // Should be negative for payment
          status: RecordStatus.PAYMENT,
          createdAt: Date.now(),
          notes: reason
        };
        this.addRecord(paymentRecord);
      }
    }
  }

  static toggleFarmerDeleteStatus(id: string, isDeleted: boolean): void {
    const farmers = this.get<Farmer[]>(STORAGE_KEYS.FARMERS, []);
    const index = farmers.findIndex(f => f.id === id);
    if (index !== -1) {
      farmers[index].isDeleted = isDeleted;
      this.set(STORAGE_KEYS.FARMERS, farmers);
    }
  }

  // --- Products ---
  static getProducts(): Product[] {
    const products = this.get<Product[]>(STORAGE_KEYS.PRODUCTS, []);
    if (products.length === 0) {
      this.set(STORAGE_KEYS.PRODUCTS, INITIAL_PRODUCTS);
      return INITIAL_PRODUCTS;
    }
    return products;
  }

  static addProduct(name: string, defaultTareWeight: number): void {
    const products = this.getProducts();
    products.push({ id: crypto.randomUUID(), name, defaultTareWeight });
    this.set(STORAGE_KEYS.PRODUCTS, products);
  }

  static deleteProduct(id: string): void {
     const products = this.getProducts().filter(p => p.id !== id);
     this.set(STORAGE_KEYS.PRODUCTS, products);
  }

  // --- Tare Presets ---
  static getTarePresets(): TarePreset[] {
    const presets = this.get<TarePreset[]>(STORAGE_KEYS.TARE_PRESETS, []);
    if (presets.length === 0) {
      this.set(STORAGE_KEYS.TARE_PRESETS, INITIAL_TARE_PRESETS);
      return INITIAL_TARE_PRESETS;
    }
    return presets;
  }

  static addTarePreset(name: string, weight: number): void {
    const presets = this.getTarePresets();
    presets.push({ id: crypto.randomUUID(), name, weight });
    this.set(STORAGE_KEYS.TARE_PRESETS, presets);
  }

  static deleteTarePreset(id: string): void {
    const presets = this.getTarePresets().filter(t => t.id !== id);
    this.set(STORAGE_KEYS.TARE_PRESETS, presets);
  }

  // --- Records ---
  static getRecords(): ProcurementRecord[] {
    const records = this.get<ProcurementRecord[]>(STORAGE_KEYS.RECORDS, []);
    // Inject seed data if empty
    if (records.length === 0) {
      this.set(STORAGE_KEYS.RECORDS, INITIAL_RECORDS);
      return INITIAL_RECORDS;
    }
    return records;
  }

  static addRecord(record: ProcurementRecord): void {
    const records = this.getRecords();
    records.push(record);
    this.set(STORAGE_KEYS.RECORDS, records);
  }

  static updateRecordWithAudit(
    recordId: string, 
    updates: Partial<ProcurementRecord>, 
    reason: string
  ): void {
    const records = this.getRecords();
    const index = records.findIndex((r) => r.id === recordId);
    
    if (index !== -1) {
      const oldRecord = records[index];
      const newRecord = { ...oldRecord, ...updates };
      
      // 1. Recalculate Weights if needed
      if (updates.grossWeight !== undefined || updates.tareWeight !== undefined) {
        newRecord.netWeight = newRecord.grossWeight - newRecord.tareWeight;
      }
      
      // 2. Recalculate Price if needed
      // Logic: If Unit Price is provided (or changed), recalc Total.
      // If only Weight changed, but Unit Price exists, recalc Total.
      if (newRecord.unitPrice !== null && newRecord.status !== RecordStatus.PAYMENT) {
        newRecord.totalPrice = newRecord.netWeight * newRecord.unitPrice;
        if (newRecord.status === RecordStatus.UNPRICED) {
            newRecord.status = RecordStatus.PRICED;
        }
      }

      // 3. Financial Impact on Farmer Balance
      if (oldRecord.totalPrice !== newRecord.totalPrice) {
        const diff = newRecord.totalPrice - oldRecord.totalPrice;
        this.rawUpdateFarmerBalance(newRecord.farmerId, diff);
      }

      // 4. Audit Logs
      (Object.keys(updates) as Array<keyof ProcurementRecord>).forEach((key) => {
        const oldVal = String(oldRecord[key]);
        const newVal = String(newRecord[key]);
        if (oldVal !== newVal) {
          this.addAuditLog({
            id: crypto.randomUUID(),
            recordId: recordId,
            fieldChanged: key,
            oldValue: oldVal,
            newValue: newVal,
            changeReason: reason,
            timestamp: Date.now(),
          });
        }
      });

      records[index] = newRecord;
      this.set(STORAGE_KEYS.RECORDS, records);
    }
  }

  // Helper for internal balance updates without circular payment record creation
  private static rawUpdateFarmerBalance(id: string, amountChange: number) {
    const farmers = this.get<Farmer[]>(STORAGE_KEYS.FARMERS, []);
    const index = farmers.findIndex(f => f.id === id);
    if (index !== -1) {
      farmers[index].balance += amountChange;
      this.set(STORAGE_KEYS.FARMERS, farmers);
    }
  }

  static batchUpdatePrice(productId: string, grade: QualityGrade, price: number): void {
    const records = this.getRecords();
    const farmersMap: Record<string, number> = {}; 
    let updated = false;

    const newRecords = records.map((record) => {
      if (
        record.productId === productId && 
        record.qualityGrade === grade && 
        record.status === RecordStatus.UNPRICED
      ) {
        updated = true;
        const newTotal = record.netWeight * price;
        
        if (!farmersMap[record.farmerId]) farmersMap[record.farmerId] = 0;
        farmersMap[record.farmerId] += newTotal;

        return {
          ...record,
          unitPrice: price,
          totalPrice: newTotal,
          status: RecordStatus.PRICED,
        };
      }
      return record;
    });

    if (updated) {
      this.set(STORAGE_KEYS.RECORDS, newRecords);
      // Update balances directly
      Object.entries(farmersMap).forEach(([farmerId, amount]) => {
        this.rawUpdateFarmerBalance(farmerId, amount);
      });
    }
  }

  // --- Reports & Stats ---
  static getFilteredRecords(
    startDate: number, 
    endDate: number, 
    farmerId?: string, 
    productId?: string
  ): ProcurementRecord[] {
    let records = this.getRecords();
    
    // Time Filter (Start of day to End of day)
    records = records.filter(r => r.createdAt >= startDate && r.createdAt <= endDate);

    if (farmerId) {
      records = records.filter(r => r.farmerId === farmerId);
    }

    if (productId) {
      // Payment records have empty productId, so we exclude them if filtering by product
      records = records.filter(r => r.productId === productId);
    }

    // Sort: Payments and Recent items first
    return records.sort((a, b) => b.createdAt - a.createdAt);
  }

  static calculateStats(records: ProcurementRecord[]): ReportStats {
    const stats: ReportStats = {
      totalNetWeight: 0,
      pricedWeight: 0,
      unpricedWeight: 0,
      totalProcurementCost: 0,
      totalSettledAmount: 0
    };

    records.forEach(r => {
      if (r.status === RecordStatus.PAYMENT) {
        // totalPrice is negative for payments, we want positive magnitude for display
        stats.totalSettledAmount += Math.abs(r.totalPrice);
      } else {
        // Procurement records
        stats.totalNetWeight += r.netWeight;
        if (r.status === RecordStatus.UNPRICED) {
          stats.unpricedWeight += r.netWeight;
        } else {
          stats.pricedWeight += r.netWeight;
          stats.totalProcurementCost += r.totalPrice;
        }
      }
    });

    return stats;
  }

  // --- Audit ---
  static getAuditLogs(): AuditLog[] {
    return this.get<AuditLog[]>(STORAGE_KEYS.AUDIT, []);
  }

  static addAuditLog(log: AuditLog): void {
    const logs = this.getAuditLogs();
    logs.push(log);
    this.set(STORAGE_KEYS.AUDIT, logs);
  }

  // --- Backup ---
  static exportData(): string {
    const data = {
      farmers: this.get(STORAGE_KEYS.FARMERS, []),
      products: this.get(STORAGE_KEYS.PRODUCTS, []),
      records: this.get(STORAGE_KEYS.RECORDS, []),
      auditLogs: this.get(STORAGE_KEYS.AUDIT, []),
      tarePresets: this.get(STORAGE_KEYS.TARE_PRESETS, []),
      timestamp: Date.now()
    };
    return JSON.stringify(data, null, 2);
  }

  static importData(jsonString: string): boolean {
    try {
      const data = JSON.parse(jsonString);
      if (data.farmers) this.set(STORAGE_KEYS.FARMERS, data.farmers);
      if (data.products) this.set(STORAGE_KEYS.PRODUCTS, data.products);
      if (data.records) this.set(STORAGE_KEYS.RECORDS, data.records);
      if (data.auditLogs) this.set(STORAGE_KEYS.AUDIT, data.auditLogs);
      if (data.tarePresets) this.set(STORAGE_KEYS.TARE_PRESETS, data.tarePresets);
      return true;
    } catch (e) {
      console.error("Import failed", e);
      return false;
    }
  }
}