const fs = require("fs");
const f = "src/lib/auth.ts";
const t = fs.readFileSync(f, "utf8");
const i = t.indexOf("getCurrentClient");
console.log(t.slice(Math.max(0, i - 300), i + 900));