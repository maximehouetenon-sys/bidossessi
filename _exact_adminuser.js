const fs = require("fs");
const p = "src/app/gestion-bidossessi/page.tsx";
let t = fs.readFileSync(p, "utf8");
const i = t.indexOf("interface AdminUser");
console.log(t.slice(i, i + 80));