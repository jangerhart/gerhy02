const express = require("express");
const axios = require("axios");
const cheerio = require("cheerio");
const app = express();
const port = process.env.PORT || 3000;

function parseZluteDily(html) {
  const $ = cheerio.load(html);
  const products = [];

  $("div.productHolder").each((i, el) => {
    const name = $(el).find("h2 a span").text().trim();
    const code = $(el).find(".code .value").text().trim();
    const price = $(el).find(".price.bs-priceLayout .value").text().trim();
    const availability = $(el).find(".AvailabilityInfo .label").text().trim();
    const description = $(el).find("p.description").text().trim();
    const url = $(el).find("h2 a").attr("href");
    const image = $(el).find("img.thumbnail").attr("data-src");

    if (name) {
      products.push({
        name,
        code,
        price: price || "na dotaz",
        availability,
        description,
        url: url ? "https://www.zlutedily.cz" + url : null,
        image: image || null,
      });
    }
  });

  return products;
}

function parseJcbDily(html) {
  const $ = cheerio.load(html);
  const products = [];

  $("article.commodityBox").each((i, el) => {
    const name = $(el).find("h3.title span").text().trim();
    const code = $(el).find(".code .code-number").text().trim();
    const priceWithVat = $(el).find(".price.normal .price-value").text().trim();
    const priceWithoutVat = $(el).find(".price.highlight .price-value").text().trim();
    const availability = $(el).find(".availability strong").text().trim();
    const isInStock = $(el).find(".c-instock").length > 0;
    const description = $(el).find(".annotation p").text().trim();
    const url = $(el).find("a.inner").attr("href");
    const image = $(el).find(".image img").attr("data-src");

    if (name) {
      products.push({
        name,
        code,
        priceWithVat: priceWithVat || null,
        priceWithoutVat: priceWithoutVat || null,
        price: priceWithoutVat || priceWithVat || "na dotaz",
        availability,
        inStock: isInStock,
        description,
        url: url ? "https://www.jcb-nahradni-dily.cz" + url : null,
        image: image ? "https://img.jcb-nahradni-dily.cz" + (image.startsWith("/") ? "" : "/") + image : null,
      });
    }
  });

  return products;
}

app.get("/", async (req, res) => {
  const query = req.query.q;

  if (!query) {
    return res.send(`<!DOCTYPE html>
<html lang="cs">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>JCB náhradní díly - Srovnávač cen</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #f0f2f5; color: #333; }
    .container { max-width: 1200px; margin: 0 auto; padding: 20px; }
    h1 { text-align: center; margin: 40px 0 10px; font-size: 1.8em; color: #1a1a2e; }
    .subtitle { text-align: center; color: #666; margin-bottom: 30px; }
    .search-form { display: flex; gap: 10px; max-width: 600px; margin: 0 auto 40px; }
    .search-form input { flex: 1; padding: 14px 18px; border: 2px solid #ddd; border-radius: 8px; font-size: 16px; outline: none; transition: border-color 0.2s; }
    .search-form input:focus { border-color: #1a1a2e; }
    .search-form button { padding: 14px 28px; background: #1a1a2e; color: white; border: none; border-radius: 8px; font-size: 16px; cursor: pointer; transition: background 0.2s; }
    .search-form button:hover { background: #16213e; }
    .footer { text-align: center; margin-top: 40px; color: #999; font-size: 14px; }
  </style>
</head>
<body>
  <div class="container">
    <h1>JCB náhradní díly</h1>
    <p class="subtitle">Srovnávač cen z více obchodů</p>
    <form class="search-form" method="GET" action="/">
      <input type="text" name="q" placeholder="Zadejte název dílu nebo kód..." autofocus>
      <button type="submit">Hledat</button>
    </form>
  </div>
</body>
</html>`);
  }

  try {
    const [zluteRes, jcbRes] = await Promise.allSettled([
      axios.get("https://www.zlutedily.cz/hledat/?q=" + encodeURIComponent(query), {
        timeout: 15000,
        headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36" }
      }),
      axios.get("https://www.jcb-nahradni-dily.cz/hledani?query=" + encodeURIComponent(query), {
        timeout: 15000,
        headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36" }
      })
    ]);

    const zluteProducts = zluteRes.status === "fulfilled" ? parseZluteDily(zluteRes.value.data) : [];
    const jcbProducts = jcbRes.status === "fulfilled" ? parseJcbDily(jcbRes.value.data) : [];

    const totalCount = zluteProducts.length + jcbProducts.length;

    res.send(`<!DOCTYPE html>
<html lang="cs">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Hledání "${query}" - JCB Srovnávač</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #f0f2f5; color: #333; }
    .container { max-width: 1400px; margin: 0 auto; padding: 20px; }
    h1 { text-align: center; margin: 20px 0 5px; font-size: 1.5em; color: #1a1a2e; }
    .search-form { display: flex; gap: 10px; max-width: 600px; margin: 10px auto 20px; }
    .search-form input { flex: 1; padding: 12px 16px; border: 2px solid #ddd; border-radius: 8px; font-size: 15px; outline: none; }
    .search-form input:focus { border-color: #1a1a2e; }
    .search-form button { padding: 12px 24px; background: #1a1a2e; color: white; border: none; border-radius: 8px; font-size: 15px; cursor: pointer; }
    .search-form button:hover { background: #16213e; }
    .results-header { text-align: center; color: #666; margin-bottom: 20px; }
    .columns { display: flex; gap: 20px; align-items: flex-start; }
    .column { flex: 1; min-width: 0; }
    .column h2 { padding: 12px 16px; border-radius: 8px 8px 0 0; font-size: 16px; }
    .column.zlute h2 { background: #1a1a2e; color: #f9c74f; }
    .column.jcb h2 { background: #e63946; color: white; }
    .product { background: white; border: 1px solid #e0e0e0; border-top: none; padding: 14px; }
    .product:last-of-type { border-radius: 0 0 8px 8px; }
    .product:nth-last-of-type(2) { border-radius: 0; }
    .product + .product { border-top: 1px solid #eee; }
    .product-name { font-weight: 600; margin-bottom: 6px; font-size: 14px; }
    .product-name a { color: #1a1a2e; text-decoration: none; }
    .product-name a:hover { text-decoration: underline; }
    .product-code { color: #888; font-size: 12px; margin-bottom: 6px; }
    .product-price { font-size: 18px; font-weight: 700; color: #2b9348; margin-bottom: 4px; }
    .product-price.na-dotaz { color: #e63946; font-size: 14px; }
    .product-availability { font-size: 12px; margin-bottom: 6px; }
    .product-availability.skladem { color: #2b9348; }
    .product-availability.nedostupne { color: #e63946; }
    .product-description { font-size: 12px; color: #777; line-height: 1.4; }
    .no-results { text-align: center; padding: 40px; color: #999; background: white; border-radius: 8px; border: 1px solid #e0e0e0; }
    .error-msg { text-align: center; padding: 20px; color: #e63946; }
    .back-link { display: block; text-align: center; margin-top: 20px; color: #666; }
    .footer { text-align: center; margin-top: 30px; color: #999; font-size: 13px; }
    @media (max-width: 800px) {
      .columns { flex-direction: column; }
    }
  </style>
</head>
<body>
  <div class="container">
    <form class="search-form" method="GET" action="/">
      <input type="text" name="q" value="${query.replace(/"/g, "&quot;")}" placeholder="Zadejte název dílu nebo kód..." autofocus>
      <button type="submit">Hledat</button>
    </form>
    <p class="results-header">Nalezeno ${totalCount} produktů pro "<strong>${query.replace(/</g, "&lt;")}</strong>"</p>
    <div class="columns">
      <div class="column zlute">
        <h2>zlutedily.cz (${zluteProducts.length})</h2>
        ${zluteProducts.length === 0 ? '<div class="no-results">Žádné produkty nenalezeny</div>' :
          zluteProducts.map(p => `
        <div class="product">
          <div class="product-name"><a href="${p.url || "#"}" target="_blank" rel="noopener">${p.name}</a></div>
          <div class="product-code">${p.code ? "Kód: " + p.code : ""}</div>
          <div class="product-price ${!p.price || p.price === "na dotaz" ? "na-dotaz" : ""}">${p.price || "Cena na dotaz"}</div>
          <div class="product-availability ${p.availability ? (p.availability.toLowerCase().includes("skladem") ? "skladem" : "nedostupne") : ""}">${p.availability || ""}</div>
          ${p.description ? '<div class="product-description">' + p.description + '</div>' : ""}
        </div>`).join("")}
      </div>
      <div class="column jcb">
        <h2>jcb-nahradni-dily.cz (${jcbProducts.length})</h2>
        ${jcbProducts.length === 0 ? '<div class="no-results">Žádné produkty nenalezeny</div>' :
          jcbProducts.map(p => `
        <div class="product">
          <div class="product-name"><a href="${p.url || "#"}" target="_blank" rel="noopener">${p.name}</a></div>
          <div class="product-code">${p.code ? "Kód: " + p.code : ""}</div>
          <div class="product-price">${p.priceWithoutVat ? p.priceWithoutVat + " bez DPH" : (p.priceWithVat ? p.priceWithVat + " s DPH" : "Cena na dotaz")}</div>
          <div class="product-availability ${p.inStock ? "skladem" : "nedostupne"}">${p.inStock ? "Skladem" : (p.availability || "Na dotaz")}</div>
          ${p.description ? '<div class="product-description">' + p.description + '</div>' : ""}
        </div>`).join("")}
      </div>
    </div>
    <a href="/" class="back-link">← Nové vyhledávání</a>
  </div>
</body>
</html>`);
  } catch (err) {
    res.status(500).send("Chyba při vyhledávání: " + err.message);
  }
});

app.listen(port, () => {
  console.log(`Aplikace běží na portu ${port}`);
});
