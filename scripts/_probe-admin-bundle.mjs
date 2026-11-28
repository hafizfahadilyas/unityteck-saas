const hosts = ['https://giftshop-sa.com', 'https://mieraf-ksa.com'];
for (const host of hosts) {
  const html = await (await fetch(`${host}/admin`)).text();
  const scripts = [...html.matchAll(/src=["']([^"']+)["']/g)]
    .map((m) => m[1])
    .filter((s) => /assets|spa|bundle|index/i.test(s));
  console.log(
    JSON.stringify(
      {
        host,
        scripts: scripts.slice(0, 12),
        hasDdtu: html.includes('Ddtu7dEo'),
        spa: html.includes('spa-bundle'),
      },
      null,
      2,
    ),
  );
}
