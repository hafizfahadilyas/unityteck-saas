const urls = [
  'https://giftshop-sa.com/assets/index-1yw86EPt.js',
  'https://giftshop-sa.com/assets/MeccaGiftsThemeView-DVeChwB3.js',
];
const markers = [
  'calculated_shipping_fee',
  'shipping/calculate',
  'matched_zone',
  'setCheckoutShippingCity',
  'checkoutShippingCity',
];

for (const u of urls) {
  const js = await (await fetch(u)).text();
  console.log('===', u, 'len', js.length);
  for (const m of markers) {
    console.log(' ', m, js.includes(m));
  }
}
