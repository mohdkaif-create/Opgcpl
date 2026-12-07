/* Adds a small set of sample masters to a database that is already in use, so the screens have
   something to show: 2 godowns, 3 customers, 4 suppliers, 1 contractor, 8 items with opening stock.

   npm run db:sample

   Only adds. Nothing is changed or deleted, and running it twice adds nothing the second time —
   a godown, party, contractor or item whose name/code is already there is left as it is.
   Phone numbers are placeholders (90000 0000x); put real ones in before sending a WhatsApp RFP. */
import "dotenv/config";
import { db } from "../src/lib/db";
import { moveStock } from "../src/lib/stock";

async function main() {
  let added = 0;

  // ── Godowns
  const godown = async (name: string, address: string, inCharge: string) => {
    const have = await db.godown.findUnique({ where: { name } });
    if (have) return have;
    added++;
    return db.godown.create({ data: { name, address, inCharge } });
  };
  const main = await godown("Main Store — Meerut", "Delhi Road, Meerut, Uttar Pradesh", "Store Keeper — Meerut");
  await godown("Site Store — Field", "Project site", "Site Store Keeper");

  // ── Parties (customers are who we bill, suppliers are who we buy from)
  type P = Parameters<typeof db.party.create>[0]["data"];
  const party = async (d: P) => {
    const have = await db.party.findFirst({ where: { name: d.name, deletedAt: null } });
    if (have) return have;
    added++;
    return db.party.create({ data: d });
  };
  await party({ name: "UP Jal Nigam (Sample)", type: "CUSTOMER", category: "Government client", gstin: "09AAAGU5678L1Z2", state: "Uttar Pradesh", billingAddress: "Civil Lines, Meerut", creditDays: 60 });
  await party({ name: "Meerut Nagar Nigam (Sample)", type: "CUSTOMER", category: "Government client", state: "Uttar Pradesh", billingAddress: "Town Hall, Meerut", creditDays: 45 });
  await party({ name: "Shree Ram Builders (Sample)", type: "CUSTOMER", category: "Other", phone: "9000000001", state: "Uttar Pradesh", billingAddress: "Garh Road, Meerut", creditDays: 30 });
  await party({ name: "Jain Pipes & Fittings (Sample)", type: "SUPPLIER", category: "Material supplier", phone: "9000000002", email: "sales@example.com", gstin: "09AAFCJ2211Q1Z7", state: "Uttar Pradesh", billingAddress: "Delhi Road, Meerut", creditDays: 45 });
  await party({ name: "Kisan Cement Agency (Sample)", type: "SUPPLIER", category: "Material supplier", phone: "9000000003", state: "Uttar Pradesh", billingAddress: "Hapur Road, Meerut", creditDays: 15 });
  await party({ name: "Sharma Hardware Store (Sample)", type: "SUPPLIER", category: "Local vendor", phone: "9000000004", state: "Uttar Pradesh", billingAddress: "Abu Lane, Meerut", creditDays: 7 });
  await party({ name: "Israr Constructions (Sample)", type: "SUPPLIER", category: "Sub-contractor", phone: "9000000005", state: "Uttar Pradesh", billingAddress: "Baghpat Road, Meerut" });

  // ── Contractor master (the name measurement entries are booked against)
  if (!(await db.contractor.findFirst({ where: { OR: [{ code: "C-S01" }, { name: "Israr Constructions (Sample)" }] } }))) {
    await db.contractor.create({ data: { code: "C-S01", name: "Israr Constructions (Sample)", category: "Pipe laying" } });
    added++;
  }

  // ── Items + opening stock in the main store
  // code, name, category, unit, HSN, GST %, sale rate, purchase rate, low-stock alert, opening qty
  const items: [string, string, string, string, string, number, number, number, number, number][] = [
    ["S-MDPE-90", "MDPE Pipe 90 mm PE-100", "Pipes", "MTR", "3917", 18, 118, 96, 500, 2000],
    ["S-MDPE-110", "MDPE Pipe 110 mm PE-100", "Pipes", "MTR", "3917", 18, 356, 312, 300, 800],
    ["S-MDPE-20", "MDPE Pipe 20 mm", "Pipes", "MTR", "3917", 18, 28, 21, 500, 1500],
    ["S-SAD-90", "Saddle 90 mm", "Fittings", "PCS", "3917", 18, 175, 142, 100, 250],
    ["S-FTA-20", "FTA Adapter 20 mm", "Fittings", "PCS", "3917", 18, 48, 36, 200, 600],
    ["S-WM-15", "Water Meter 15 mm", "Meters", "PCS", "9028", 18, 2550, 2150, 50, 120],
    ["S-SV-100", "Sluice Valve 100 mm", "Valves", "PCS", "8481", 18, 6400, 5450, 5, 12],
    ["S-CEM-43", "Cement OPC 43 Grade", "Civil", "BAG", "2523", 28, 410, 365, 100, 300],
  ];
  for (const [code, name, category, unit, hsn, gst, sale, buy, low, qty] of items) {
    if (await db.item.findUnique({ where: { code } })) continue;
    const it = await db.item.create({ data: { code, name, kind: "PRODUCT", category, unit, hsn, gstRate: gst, salePrice: sale, purchasePrice: buy, lowStockAlert: low, defaultGodownId: main.id } });
    await db.$transaction((tx) => moveStock(tx, [{ itemId: it.id, godownId: main.id, qty, rate: buy, type: "OPENING", note: "Opening stock (sample)" }]));
    added++;
  }

  console.log(added ? `Sample data added: ${added} new record(s). Everything is marked "(Sample)" or coded S-… so it is easy to spot.` : "Sample data is already there — nothing added.");
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => db.$disconnect());
