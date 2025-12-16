import { AuditLog, Farmer, ProcurementRecord, Product, RecordStatus, QualityGrade, TarePreset, ReportStats } from '../types';

const STORAGE_KEYS = {
  FARMERS: 'vw_farmers',
  PRODUCTS: 'vw_products',
  RECORDS: 'vw_records',
  AUDIT: 'vw_audit_logs',
  TARE_PRESETS: 'vw_tare_presets',
};

// --- Initial Seed Data ---

const INITIAL_FARMERS: Farmer[] = [
  { id: 'f1', name: '张三 (老张)', phone: '138-0000-0001', balance: 0, isDeleted: false },
  { id: 'f2', name: '李四嫂', phone: '138-0000-0002', balance: 0, isDeleted: false },
  { id: 'f3', name: '王五', phone: '138-0000-0003', balance: 0, isDeleted: false },
  { id: 'f4', name: '赵六 (大户)', phone: '139-8888-9999', balance: 0, isDeleted: false },
  { id: 'f5', name: '钱七', phone: '136-1234-5678', balance: 0, isDeleted: false },
  { id: 'f6', name: '孙悟空 (花果山)', phone: '139-9999-0001', balance: 0, isDeleted: false },
  { id: 'f7', name: '猪八戒', phone: '139-9999-0002', balance: 0, isDeleted: false },
  { id: 'f8', name: '沙僧', phone: '139-9999-0003', balance: 0, isDeleted: false },
];

const INITIAL_PRODUCTS: Product[] = [
  { id: 'p1', name: '西红柿', defaultTareWeight: 2.5 },
  { id: 'p2', name: '土豆', defaultTareWeight: 1.0 },
  { id: 'p3', name: '洋葱', defaultTareWeight: 1.0 },
  { id: 'p4', name: '大白菜', defaultTareWeight: 0.5 },
  { id: 'p5', name: '青椒', defaultTareWeight: 1.5 },
  { id: 'p6', name: '黄瓜', defaultTareWeight: 2.0 },
  { id: 'p7', name: '茄子', defaultTareWeight: 2.0 },
  { id: 'p8', name: '花菜', defaultTareWeight: 1.5 },
  { id: 'p9', name: '胡萝卜', defaultTareWeight: 1.2 },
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

  // Define simulated price trends (Start Price -> Daily Change)
  // We make the change larger to be visible in the sparkline
  const productTrends: Record<string, { start: number, change: number }> = {
    'p1': { start: 2.5, change: 0.25 },   // Tomato: Rising significantly (Hot)
    'p2': { start: 1.8, change: -0.02 },  // Potato: Stable/Slight drop
    'p3': { start: 0.9, change: 0.00 },   // Onion: Flat
    'p4': { start: 0.5, change: 0.08 },   // Cabbage: Slow rise
    'p5': { start: 4.5, change: -0.4 },   // Pepper: Dropping fast
    'p6': { start: 2.0, change: 0.15 },   // Cucumber: Rising
    'p7': { start: 2.5, change: 0.1 },
    'p8': { start: 3.5, change: -0.15 },
    'p9': { start: 1.2, change: 0.05 },
  };

  // Generate 7 days of history (enough for the 5-day chart)
  for (let day = 0; day < 7; day++) {
    const date = new Date(now);
    date.setDate(date.getDate() - day);
    const isToday = day === 0;

    // 1. GUARANTEED DATA: Generate at least one 4-star record for each product
    // This ensures the "Trend Line" has no gaps (zeros)
    INITIAL_PRODUCTS.forEach((product, pIdx) => {
        const trend = productTrends[product.id] || { start: 2, change: 0 };
        // Price Calculation: Start Price + (Days passed since start of simulation * change)
        // We simulate "start" as price 7 days ago.
        // Current Price ~ start + ((7 - day) * change)
        const daysPassed = 7 - day;
        const basePrice = trend.start + (daysPassed * trend.change);
        const noise = basePrice * ((Math.random() * 0.05) - 0.025); // Small noise
        const finalPrice = parseFloat(Math.max(0.1, basePrice + noise).toFixed(2));

        const farmer = INITIAL_FARMERS[pIdx % INITIAL_FARMERS.length]; // Rotate farmers
        const hour = 8 + Math.floor(Math.random() * 4); // Morning market
        const timestamp = new Date(date).setHours(hour, 30, 0, 0);

        records.push({
            id: `guaranteed_${day}_${product.id}`,
            farmerId: farmer.id,
            productId: product.id,
            grossWeight: 50 + Math.random() * 50,
            tareWeight: product.defaultTareWeight,
            netWeight: 45 + Math.random() * 50,
            qualityGrade: 4, // Explicitly 4 Star for the dashboard
            unitPrice: finalPrice,
            totalPrice: finalPrice * (45 + Math.random() * 50),
            status: RecordStatus.PRICED, // Always priced for history
            createdAt: timestamp,
            notes: '系统生成'
        });
    });

    // 2. RANDOM DATA: Add extra noise/volume
    const extraCount = 10;
    for (let i = 0; i < extraCount; i++) {
        const farmer = INITIAL_FARMERS[Math.floor(Math.random() * INITIAL_FARMERS.length)];
        const product = INITIAL_PRODUCTS[Math.floor(Math.random() * INITIAL_PRODUCTS.length)];
        
        const hour = 6 + Math.floor(Math.random() * 12);
        const timestamp = new Date(date).setHours(hour, 0, 0, 0);

        const net = 20 + Math.floor(Math.random() * 200);
        const gross = parseFloat((net + product.defaultTareWeight).toFixed(2));
        
        // Random Grade
        const r = Math.random();
        let grade: QualityGrade = 4;
        if (r > 0.6) grade = 5;
        else if (r < 0.2) grade = 3;

        // Today's Unpriced Data
        let status = RecordStatus.PRICED;
        let unitPrice: number | null = null;
        let totalPrice = 0;

        if (isToday && Math.random() > 0.3) {
            status = RecordStatus.UNPRICED;
        } else {
             // Priced
             const trend = productTrends[product.id];
             const daysPassed = 7 - day;
             const base = trend.start + (daysPassed * trend.change);
             unitPrice = parseFloat((base + (Math.random()*0.2 - 0.1)).toFixed(2));
             totalPrice = parseFloat((net * unitPrice).toFixed(2));
        }

        records.push({
            id: `random_${day}_${i}`,
            farmerId: farmer.id,
            productId: product.id,
            grossWeight: gross,
            tareWeight: product.defaultTareWeight,
            netWeight: net,
            qualityGrade: grade,
            unitPrice,
            totalPrice,
            status,
            createdAt: timestamp,
            notes: status === RecordStatus.UNPRICED ? '待定' : ''
        });
    }
  }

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

      if (reason === '现金结算') {
        const paymentRecord: ProcurementRecord = {
          id: crypto.randomUUID(),
          farmerId: id,
          productId: '', 
          grossWeight: 0,
          tareWeight: 0,
          netWeight: 0,
          qualityGrade: null,
          unitPrice: null,
          totalPrice: amountChange, 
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

  static updateProduct(id: string, name: string, defaultTareWeight: number): void {
    const products = this.getProducts();
    const index = products.findIndex(p => p.id === id);
    if (index !== -1) {
        products[index] = { ...products[index], name, defaultTareWeight };
        this.set(STORAGE_KEYS.PRODUCTS, products);
    }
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

  static updateTarePreset(id: string, name: string, weight: number): void {
    const presets = this.getTarePresets();
    const index = presets.findIndex(t => t.id === id);
    if (index !== -1) {
        presets[index] = { ...presets[index], name, weight };
        this.set(STORAGE_KEYS.TARE_PRESETS, presets);
    }
  }

  static deleteTarePreset(id: string): void {
    const presets = this.getTarePresets().filter(t => t.id !== id);
    this.set(STORAGE_KEYS.TARE_PRESETS, presets);
  }

  // --- Records ---
  static getRecords(): ProcurementRecord[] {
    const records = this.get<ProcurementRecord[]>(STORAGE_KEYS.RECORDS, []);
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

  static deleteRecordWithAudit(recordId: string, reason: string): void {
    const records = this.getRecords();
    const index = records.findIndex(r => r.id === recordId);
    if (index !== -1) {
        const record = records[index];
        
        // Reverse Financial Impact if it had a price (either Procurement cost or Payment)
        if (record.totalPrice !== 0) {
            // If it was a cost (positive), we subtract it (credit farmer).
            // If it was a payment (negative), we subtract it (add debt to farmer).
            this.rawUpdateFarmerBalance(record.farmerId, -record.totalPrice);
        }

        // Audit
        this.addAuditLog({
            id: crypto.randomUUID(),
            recordId: record.id,
            fieldChanged: 'DELETED',
            oldValue: 'EXISTING',
            newValue: 'DELETED',
            changeReason: reason,
            timestamp: Date.now()
        });

        records.splice(index, 1);
        this.set(STORAGE_KEYS.RECORDS, records);
    }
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
      
      // Weight Calculation Logic: Prefer Net Weight updates or Recalculate Net from Gross
      if (updates.netWeight !== undefined) {
         // If Net Weight is explicitly updated, recalculate Gross to maintain consistency (Gross = Net + Tare)
         // Assuming Tare Weight hasn't changed unless specified
         newRecord.netWeight = updates.netWeight;
         newRecord.grossWeight = parseFloat((newRecord.netWeight + newRecord.tareWeight).toFixed(2));
      } else if (updates.grossWeight !== undefined || updates.tareWeight !== undefined) {
         // Fallback: If Gross or Tare changed (and Net wasn't specified), recalculate Net
         newRecord.netWeight = parseFloat((newRecord.grossWeight - newRecord.tareWeight).toFixed(2));
      }
      
      if (newRecord.unitPrice !== null && newRecord.status !== RecordStatus.PAYMENT) {
        newRecord.totalPrice = newRecord.netWeight * newRecord.unitPrice;
        if (newRecord.status === RecordStatus.UNPRICED) {
            newRecord.status = RecordStatus.PRICED;
        }
      }

      if (oldRecord.totalPrice !== newRecord.totalPrice) {
        const diff = newRecord.totalPrice - oldRecord.totalPrice;
        this.rawUpdateFarmerBalance(newRecord.farmerId, diff);
      }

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
      Object.entries(farmersMap).forEach(([farmerId, amount]) => {
        this.rawUpdateFarmerBalance(farmerId, amount);
      });
    }
  }

  static getFilteredRecords(
    startDate: number, 
    endDate: number, 
    farmerId?: string, 
    productId?: string
  ): ProcurementRecord[] {
    let records = this.getRecords();
    records = records.filter(r => r.createdAt >= startDate && r.createdAt <= endDate);
    if (farmerId) records = records.filter(r => r.farmerId === farmerId);
    if (productId) records = records.filter(r => r.productId === productId);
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
        stats.totalSettledAmount += Math.abs(r.totalPrice);
      } else {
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

  static getAuditLogs(): AuditLog[] {
    return this.get<AuditLog[]>(STORAGE_KEYS.AUDIT, []);
  }

  static addAuditLog(log: AuditLog): void {
    const logs = this.getAuditLogs();
    logs.push(log);
    this.set(STORAGE_KEYS.AUDIT, logs);
  }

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