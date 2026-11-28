const url = 'https://giftshop-sa.com/assets/StoreInventory-THuGJ3Et.js';
const r = await fetch(url);
const t = await r.text();
console.log(
  JSON.stringify(
    {
      s: r.status,
      len: t.length,
      hasMovements: t.includes('stock-movements') || t.includes('InventoryMovements'),
      hasC5: t.includes('c5'),
      hasWh: t.includes('warehouses'),
    },
    null,
    2,
  ),
);
