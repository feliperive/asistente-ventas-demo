import { createInterface } from "node:readline/promises";
import { existsSync } from "node:fs";
import { crearConversacion, responder } from "./asistente.js";
import { resumenParaVendedor } from "./ficha.js";
import { modeloSimulado } from "./modelos/simulado.js";
import { modeloClaude } from "./modelos/claude.js";

const real = process.argv.includes("--real");
if (real && existsSync(".env")) process.loadEnvFile(".env");
const c = crearConversacion(real ? await modeloClaude() : modeloSimulado(), { anuncio: "urbana-verano" });
const consola = createInterface({ input: process.stdin, output: process.stdout });

console.log(`Pedal Eléctrico (tienda ficticia), modelo ${real ? "real" : "simulado"}. Escribe /ficha para ver lo que recibe el vendedor.`);
consola.setPrompt("\nTú: ");
consola.prompt();
for await (const linea of consola) {
  if (linea.trim() === "/ficha") resumenParaVendedor(c).forEach(([k, v]) => console.log(`  ${k}: ${v}`));
  else if (linea.trim()) console.log(`Asistente: ${(await responder(c, linea)) ?? "(ya atiende una persona)"}`);
  consola.prompt();
}
