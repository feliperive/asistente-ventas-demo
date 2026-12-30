import { crearConversacion, responder } from "./asistente.js";
import { ejecutar } from "./herramientas.js";
import { recordarMontos } from "./verificador.js";
import { guion } from "./guion.js";
import { resumenParaVendedor } from "./ficha.js";
import { decidirSeguimiento } from "./seguimiento.js";
import { modeloQueDice, modeloSimulado } from "./modelos/simulado.js";

const titulo = (t) => console.log(`\n== ${t} ==`);
const ficha = (c) => resumenParaVendedor(c).forEach(([k, v]) => console.log(`  ${k}: ${v}`));

console.log("Tienda inventada y modelo simulado: no usa internet ni una llave.");

titulo("Llega desde un anuncio con un precio viejo y termina agendando");
let c = crearConversacion(modeloSimulado(), { anuncio: "urbana-verano" });
for (const m of guion) {
  console.log(`\nMarcela:   ${m}`);
  console.log(`Asistente: ${(await responder(c, m)).replaceAll("\n", "\n           ")}`);
}
console.log("\nLo que recibe el vendedor:");
ficha(c);

titulo("Un modelo que se equivoca");
for (const mala of [
  "La Urbana 400 te queda en $850.000",
  "La Urbana 400 está a $1.290.000",
  "¡Listo! Tu visita quedó agendada para el viernes",
]) {
  c = crearConversacion(modeloQueDice(mala), { anuncio: "sendero-enero" });
  recordarMontos(c.montos, ejecutar(c, "buscar_bicicletas", { consulta: "sendero" }));
  await responder(c, "¿Y la Urbana?");
  console.log(`\n  Quiso decir: "${mala}"\n  Frenada:     ${c.registro.frenadas[0].problemas.join(" ")}`);
}

titulo("Alguien deja de responder");
const ahora = new Date("2027-01-05T18:00:00-03:00");
c = crearConversacion(modeloSimulado(), { anuncio: "sendero-enero", reloj: () => ahora });
await responder(c, "¿Qué precio tiene?");
for (const horas of [1, 4, 16, 40]) {
  const d = decidirSeguimiento(c, new Date(ahora.getTime() + horas * 3_600_000));
  console.log(`  ${horas} h después: ${d.accion}${d.motivo ? ` (${d.motivo})` : `, "${d.texto}"`}`);
}
