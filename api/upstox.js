// Vercel serverless proxy for Upstox market data (GET only, allow-listed paths).
// The page sends your access token in the Authorization header; nothing is stored here.
const ALLOW = [
  "v2/option/chain",
  "v2/option/contract",
  "v2/market-quote/ltp",
  "v2/market-quote/quotes",
];

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  const q = Object.assign({}, req.query);
  const p = String(q.p || "").replace(/^\/+/, "");
  delete q.p;

  if (p === "health") {
    return res.status(200).json({
      status: "success",
      data: { proxy: true, has_auth: !!req.headers.authorization },
    });
  }
  if (req.method !== "GET") {
    return res.status(405).json({ status: "error", message: "GET only" });
  }
  if (!ALLOW.includes(p)) {
    return res.status(400).json({ status: "error", message: "path not allowed: " + p });
  }
  const auth = req.headers.authorization;
  if (!auth) {
    return res.status(401).json({ status: "error", message: "no Authorization header: paste your Upstox access token in the page" });
  }
  try {
    const r = await fetch("https://api.upstox.com/" + p + "?" + new URLSearchParams(q), {
      headers: { Accept: "application/json", Authorization: auth },
    });
    const body = await r.text();
    res.status(r.status).setHeader("Content-Type", "application/json").send(body);
  } catch (e) {
    res.status(502).json({ status: "error", message: "upstream failed: " + e.message });
  }
};
