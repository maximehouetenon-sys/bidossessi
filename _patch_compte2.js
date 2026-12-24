const fs = require("fs");
const p = "src/app/compte/page.tsx";
let t = fs.readFileSync(p, "utf8");

const importOld = `  KeyRound,
  CreditCard,
  RefreshCw,
} from "lucide-react";`;
const importNew = `  KeyRound,
  CreditCard,
  RefreshCw,
  Users,
  Gift,
} from "lucide-react";`;
if (!t.includes(importOld)) { console.error("IMPORT NOT FOUND"); process.exit(1); }
t = t.replace(importOld, importNew);

const section = [
  `              <div className="bg-white rounded-[28px] border border-slate-200/80 p-5 sm:p-6 space-y-4 shadow-xs">`,
  `                <h2 className="font-display font-bold text-base text-[#0B2447] flex items-center gap-2">`,
  `                  <Gift className="w-4 h-4 text-[#FF6B00]" />`,
  `                  Programme d&#39;affiliation BIDOSSESSI`,
  `                </h2>`,
  `                <p className="text-xs text-slate-500 leading-relaxed">`,
  `                  Partagez votre lien personnel et gagnez 5% commission sur chaque`,
  `                  commande réalisée via votre lien. Votre code unique est`,
  `                  <code className="px-1.5 py-0.5 rounded bg-[#F4F6FA] text-[#0F2C6B] font-mono font-bold text-xs">`,
  `                    BDS-CLIENT-0001`,
  `                  </code>`,
  `                  . Partagez-le sur vos réseaux sociaux.`,
  `                </p>`,
  `                <div className="flex flex-wrap gap-2">`,
  `                  <a`,
  `                    href="/api/affiliate?code=BDS-CLIENT-0001"`,
  `                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#0F2C6B] hover:bg-[#FF6B00] text-white text-xs font-bold transition cursor-pointer"`,
  `                  >`,
  `                    <Users className="w-3.5 h-3.5" />`,
  `                    Obtenir mon lien d&#39;affiliation`,
  `                  </a>`,
  `                  <button`,
  `                    type="button"`,
  `                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#F4F6FA] hover:bg-slate-200 text-[#0B2447] text-xs font-bold transition cursor-pointer"`,
  `                  >`,
  `                    <Gift className="w-3.5 h-3.5" />`,
  `                    Partager sur WhatsApp`,
  `                  </button>`,
  `                </div>`,
  `              </div>`,
].join("\n");

const anchor = `            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">`;
if (!t.includes(anchor)) { console.error("ANCHOR NOT FOUND"); process.exit(1); }
const replacement = `            </div>
            ${section}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">`;
t = t.replace(anchor, replacement);

fs.writeFileSync(p, t, "utf8");
console.log("compte page patched with affiliation section");