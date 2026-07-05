const express = require("express");
const app = express();
const port = process.env.PORT || 3000;

app.get("/", (req, res) => {
  res.send("<h1>Ahoj světe!</h1><p>Toto je moje první Node.js aplikace.</p>");
});

app.get("/info", (req, res) => {
  res.json({ app: "Node.js app", version: "1.0.0", author: "Jangerhart" });
});

app.listen(port, () => {
  console.log(`Aplikace běží na portu ${port}`);
});
