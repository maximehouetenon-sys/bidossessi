const fs = require("fs");
const t = fs.readFileSync("src/lib/db.ts", "utf8");
const lines = t.split("\n").filter((l) => /CREATE TABLE/i.test(l));
console.log(lines.join("\n"));