import type { Db, Expense, Item, Movement, PaymentMethod, User } from './types';
import { addDays, today, toISODate } from './dates';

export const DEFAULT_CATEGORIES = [
  'Salaries & Wages',
  'Transport & Logistics',
  'Fuel & Generator',
  'Utilities',
  'Rent',
  'Office Supplies',
  'Repairs & Maintenance',
  'Packaging Materials',
  'Marketing',
  'Bank Charges',
  'Taxes & Levies',
  'Miscellaneous',
];

/** Demo sign-ins, shown on the login screen in demo mode. */
export const DEMO_USERS: User[] = [
  { id: 'u-md', name: 'Aminu Bello', email: 'md@tecniseeds.demo', role: 'md', active: true, password: 'demo1234', createdAt: '2026-01-05T09:00:00.000Z' },
  { id: 'u-admin', name: 'Grace Okafor', email: 'admin@tecniseeds.demo', role: 'admin', active: true, password: 'demo1234', createdAt: '2026-01-05T09:00:00.000Z' },
  { id: 'u-acct', name: 'Ibrahim Yusuf', email: 'accounts@tecniseeds.demo', role: 'accountant', active: true, password: 'demo1234', createdAt: '2026-01-05T09:00:00.000Z' },
  { id: 'u-wh', name: 'Musa Danladi', email: 'warehouse@tecniseeds.demo', role: 'warehouse', active: true, password: 'demo1234', createdAt: '2026-01-05T09:00:00.000Z' },
];

const ITEMS: Item[] = [
  { id: 'i-maize', name: 'Hybrid maize seed', unit: 'bag (10 kg)', reorderLevel: 150, active: true },
  { id: 'i-rice', name: 'Rice seed FARO 44', unit: 'bag (25 kg)', reorderLevel: 80, active: true },
  { id: 'i-sorghum', name: 'Sorghum seed', unit: 'bag (10 kg)', reorderLevel: 60, active: true },
  { id: 'i-soy', name: 'Soybean seed', unit: 'bag (25 kg)', reorderLevel: 60, active: true },
  { id: 'i-cowpea', name: 'Cowpea seed', unit: 'bag (10 kg)', reorderLevel: 50, active: true },
  { id: 'i-npk', name: 'NPK 15:15:15 fertiliser', unit: 'bag (50 kg)', reorderLevel: 100, active: true },
  { id: 'i-urea', name: 'Urea fertiliser', unit: 'bag (50 kg)', reorderLevel: 80, active: true },
  { id: 'i-herb', name: 'Herbicide (glyphosate)', unit: 'litre', reorderLevel: 200, active: true },
  { id: 'i-sacks', name: 'Branded packaging sacks', unit: 'piece', reorderLevel: 1000, active: true },
];

/** Small deterministic PRNG so the demo data is the same on every device. */
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

export function buildSeed(): Db {
  const r = rng(20261128);
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  const end = today();
  const sixBack = new Date();
  sixBack.setMonth(sixBack.getMonth() - 6, 1);
  const start = toISODate(sixBack);
  const expenses: Expense[] = [];
  const movements: Movement[] = [];
  let e = 0;
  let m = 0;

  const payees: Record<string, string[]> = {
    'Transport & Logistics': ['GIG Logistics', 'Kano Haulage Ltd', 'Danjuma Trucks'],
    'Fuel & Generator': ['NNPC Retail', 'Total Energies', 'Oando Station'],
    Utilities: ['Kaduna Electric', 'Water Board', 'MTN Business'],
    'Office Supplies': ['Office Mart', 'Jumia Business', 'Shoprite'],
    'Repairs & Maintenance': ['Musa Electricals', 'FixIt Ventures', 'Generator Clinic'],
    'Packaging Materials': ['Lagos Polysacks', 'Northern Packaging Co.'],
    Marketing: ['AgroRadio FM', 'PrintHub Kaduna', 'Farmers Expo Ltd'],
    'Bank Charges': ['Access Bank', 'Zenith Bank'],
    'Taxes & Levies': ['Kaduna State IRS', 'Local Government Council'],
    Miscellaneous: ['Petty cash', 'Staff welfare'],
  };
  const descs: Record<string, string[]> = {
    'Transport & Logistics': ['Haulage of seed to Zaria depot', 'Delivery to distributors, Kano', 'Truck hire for fertiliser pickup'],
    'Fuel & Generator': ['Diesel for warehouse generator', 'Fuel for delivery van', 'Generator servicing fuel'],
    Utilities: ['Electricity bill', 'Water bill', 'Internet subscription'],
    'Office Supplies': ['Printer paper and toner', 'Stationery restock', 'Cleaning supplies'],
    'Repairs & Maintenance': ['Forklift repair', 'Warehouse roof patching', 'Generator repair'],
    'Packaging Materials': ['Woven polypropylene sacks', 'Labels and seals'],
    Marketing: ['Radio jingle, planting season', 'Flyers and banners', 'Farmers field day'],
    'Bank Charges': ['Monthly account maintenance', 'Transfer charges'],
    'Taxes & Levies': ['Business premises levy', 'Withholding tax remittance'],
    Miscellaneous: ['Staff lunch, stock count day', 'First aid supplies'],
  };
  const methods: PaymentMethod[] = ['Bank transfer', 'Bank transfer', 'Bank transfer', 'Cash', 'POS / Card', 'Cheque'];
  const stamp = (d: string) => `${d}T10:00:00.000Z`;
  const addExpense = (date: string, category: string, amount: number, description: string, payee: string, method: PaymentMethod) => {
    e++;
    expenses.push({
      id: `e-${e}`,
      date,
      amount: Math.round(amount / 100) * 100,
      category,
      description,
      payee,
      paymentMethod: method,
      reference: `PV-${date.slice(2, 4)}${String(e).padStart(4, '0')}`,
      status: 'active',
      createdBy: r() < 0.7 ? 'u-acct' : 'u-admin',
      createdAt: stamp(date),
      updatedAt: stamp(date),
    });
  };

  const customers = ['Agro Dealers Kano', 'Zaria Farmers Co-op', 'Bauchi Agro Hub', 'Kaduna ADP', 'Funtua Seed Store', 'Jos Plateau Farms'];
  const suppliers = ['Seed Production Farm, Kaduna', 'Out-grower scheme, Zaria', 'Indorama Fertiliser', 'Notore Chemicals', 'Lagos Polysacks', 'Agro Chemicals Ltd'];

  // Opening stock, recorded as goods received on the first day.
  const opening: Record<string, number> = { 'i-maize': 900, 'i-rice': 400, 'i-sorghum': 300, 'i-soy': 300, 'i-cowpea': 250, 'i-npk': 600, 'i-urea': 450, 'i-herb': 1200, 'i-sacks': 6000 };
  const stock: Record<string, number> = {};
  for (const it of ITEMS) {
    m++;
    stock[it.id] = opening[it.id];
    movements.push({ id: `m-${m}`, type: 'in', date: start, itemId: it.id, quantity: opening[it.id], party: 'Opening stock', reference: 'OPEN-001', notes: 'Opening balance', status: 'active', recordedBy: 'u-wh', createdAt: stamp(start) });
  }

  for (let d = addDays(start, 1); d <= end; d = addDays(d, 1)) {
    const dt = new Date(`${d}T12:00:00`);
    const dow = dt.getDay();
    const dom = dt.getDate();
    const month = dt.getMonth();
    const season = month >= 3 && month <= 6 ? 1.6 : 1; // April–July planting season is busier
    if (dom === 25) addExpense(d, 'Salaries & Wages', 4_850_000 + r() * 250_000, 'Monthly staff salaries', 'Staff payroll', 'Bank transfer');
    if (dom === 1) addExpense(d, 'Rent', 1_250_000, 'Warehouse and office rent', 'Barnawa Properties Ltd', 'Bank transfer');
    if (dom === 28) addExpense(d, 'Bank Charges', 18_000 + r() * 12_000, 'Monthly account maintenance', 'Access Bank', 'Bank transfer');
    if (dow === 0) continue;
    if (r() < 0.55) {
      const cat = pick(['Transport & Logistics', 'Transport & Logistics', 'Fuel & Generator', 'Fuel & Generator', 'Utilities', 'Office Supplies', 'Repairs & Maintenance', 'Packaging Materials', 'Marketing', 'Taxes & Levies', 'Miscellaneous']);
      const base: Record<string, number> = { 'Transport & Logistics': 180_000, 'Fuel & Generator': 95_000, Utilities: 70_000, 'Office Supplies': 35_000, 'Repairs & Maintenance': 120_000, 'Packaging Materials': 260_000, Marketing: 150_000, 'Taxes & Levies': 200_000, Miscellaneous: 25_000 };
      addExpense(d, cat, base[cat] * (0.5 + r()) * (cat === 'Transport & Logistics' ? season : 1), pick(descs[cat]), pick(payees[cat]), pick(methods));
    }

    // Warehouse: dispatches most working days, receipts a few times a week.
    const outs = Math.floor(r() * 3 * season);
    for (let k = 0; k < outs; k++) {
      const it = pick(ITEMS.slice(0, 8));
      const qty = Math.max(5, Math.round((it.id === 'i-herb' ? 60 : 25) * (0.4 + r()) * season));
      if (stock[it.id] - qty < 0) continue;
      stock[it.id] -= qty;
      m++;
      movements.push({ id: `m-${m}`, type: 'out', date: d, itemId: it.id, quantity: qty, party: pick(customers), reference: `DN-${String(m).padStart(5, '0')}`, notes: '', status: 'active', recordedBy: 'u-wh', createdAt: stamp(d) });
    }
    if (r() < 0.3) {
      const it = pick(ITEMS);
      const qty = Math.round((it.id === 'i-sacks' ? 1500 : it.id === 'i-herb' ? 300 : 120) * (0.6 + r()));
      stock[it.id] += qty;
      m++;
      const supplier = it.id.startsWith('i-n') || it.id === 'i-urea' ? 'Indorama Fertiliser' : it.id === 'i-herb' ? 'Agro Chemicals Ltd' : it.id === 'i-sacks' ? 'Lagos Polysacks' : pick(suppliers.slice(0, 2));
      movements.push({ id: `m-${m}`, type: 'in', date: d, itemId: it.id, quantity: qty, party: supplier, reference: `GRN-${String(m).padStart(5, '0')}`, notes: '', status: 'active', recordedBy: 'u-wh', createdAt: stamp(d) });
    }
  }

  return {
    version: 1,
    users: DEMO_USERS,
    expenses: expenses.reverse(),
    categories: DEFAULT_CATEGORIES,
    items: ITEMS,
    movements: movements.reverse(),
    audit: [
      { id: 'a-0', at: new Date().toISOString(), userId: 'system', userName: 'System', action: 'seeded', entity: 'session', entityId: '-', summary: `Demo data loaded (${toISODate(new Date())})` },
    ],
  };
}
