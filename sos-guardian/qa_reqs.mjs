export default async function run(page, ui) {
  const reqs = [];
  page.on('request', r => reqs.push({ url: r.url(), resourceType: r.resourceType() }));
  await page.goto('http://127.0.0.1:8086/', { waitUntil: 'load' });
  return { reqs };
}
