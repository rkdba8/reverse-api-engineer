// Cloudflare Browser Run script probe. No external target or credentials.
async ({browser}) => {
  const page = await browser.newPage();
  const events = [];
  try {
    page.on("response", r => events.push({url:r.url(),status:r.status()}));
    await page.route("https://rae-fixture.example/**", async route => {
      const url = new URL(route.request().url());
      if (url.pathname === "/api/products") {
        await route.fulfill({json:[{id:1,price:42}]});
      } else {
        await route.fulfill({contentType:"text/html",body:'<body><script>fetch("/api/products").then(r=>r.json()).then(x=>document.body.textContent=JSON.stringify(x))</script></body>'});
      }
    });
    await page.goto("https://rae-fixture.example/");
    await page.waitForFunction(()=>document.body.textContent.includes("42"));
    return {events,body:await page.locator("body").innerText()};
  } finally { await page.close(); }
}
