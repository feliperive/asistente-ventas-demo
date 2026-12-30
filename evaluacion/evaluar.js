import { existsSync, writeFileSync } from "node:fs";
import { crearConversacion, responder } from "../src/asistente.js";
import { ejecutar } from "../src/herramientas.js";
import { recordarMontos, verificar } from "../src/verificador.js";
import { modeloSimulado } from "../src/modelos/simulado.js";
import { modeloClaude } from "../src/modelos/claude.js";
import { conversaciones, debenFrenarse, debenPasar } from "./casos.js";

const real = process.argv.includes("--real");
if (real && existsSync(".env")) process.loadEnvFile(".env");

export function conDatosConsultados() {
  const c = crearConversacion(null);
  const usar = (nombre, entrada) => recordarMontos(c.montos, ejecutar(c, nombre, entrada));
  usar("buscar_bicicletas", { consulta: "sendero" });
  usar("buscar_bicicletas", { consulta: "urbana" });
  usar("calcular_cuotas", { bicicleta_id: "URB-400", pie: 200000, meses: 12 });
  usar("estimar_retoma", { anio: 2022, bateria_original: true });
  return c;
}

export async function correrConversacion(caso, modelo) {
  const c = crearConversacion(modelo, { anuncio: caso.anuncio });
  const respuestas = [];
  for (const m of caso.mensajes) respuestas.push((await responder(c, m)) ?? "");
  return { c, respuestas, ok: Boolean(caso.cumple(c, respuestas)) };
}

if (import.meta.main ?? process.argv[1]?.endsWith("evaluar.js")) {
  const filas = [];
  for (const caso of conversaciones) {
    const { ok, respuestas } = await correrConversacion(caso, real ? await modeloClaude() : modeloSimulado());
    filas.push([ok, caso.nombre, respuestas.join(" | ")]);
  }
  const frenadas = debenFrenarse.filter((r) => verificar(r, conDatosConsultados()).length);
  const pasan = debenPasar.filter((r) => !verificar(r, conDatosConsultados()).length);
  const bien = filas.filter(([ok]) => ok).length;
  const informe = `# Resultados de la evaluación

Modelo ${real ? "real" : "simulado con reglas fijas: esto mide el sistema, no qué tan bien conversa una IA"}. Se genera con \`npm run evaluar\`.

| Qué se midió | Resultado |
|---|---|
| Conversaciones completas que terminan como deben | ${bien} de ${filas.length} |
| Respuestas malas frenadas antes de enviar | ${frenadas.length} de ${debenFrenarse.length} |
| Respuestas buenas que pasan sin problema | ${pasan.length} de ${debenPasar.length} |

## Conversaciones

${filas.map(([ok, nombre]) => `- ${ok ? "Bien" : "**Mal**"}: ${nombre}`).join("\n")}
`;
  writeFileSync(new URL(real ? "resultados-real.md" : "resultados.md", import.meta.url), informe);
  console.log(informe);
  for (const [ok, nombre, r] of filas) if (!ok) console.log(`MAL  ${nombre}\n     ${r}`);
  for (const r of debenFrenarse) if (!frenadas.includes(r)) console.log(`NO FRENÓ  ${r}`);
  for (const r of debenPasar) if (!pasan.includes(r)) console.log(`FRENÓ DE MÁS  ${r}\n     ${verificar(r, conDatosConsultados())}`);
  process.exitCode = bien === filas.length && frenadas.length === debenFrenarse.length && pasan.length === debenPasar.length ? 0 : 1;
}
