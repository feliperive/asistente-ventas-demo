// Dibuja la conversación de ejemplo tal como la produce el sistema. No hay textos puestos a mano
// en las respuestas: si cambia el comportamiento, cambia la imagen.
import { writeFileSync } from "node:fs";
import { crearConversacion, responder } from "./asistente.js";
import { guion } from "./guion.js";
import { resumenParaVendedor } from "./ficha.js";
import { verificar } from "./verificador.js";
import { modeloSimulado } from "./modelos/simulado.js";

const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;");
function partir(texto, ancho) {
  return texto.split("\n").flatMap((parrafo) => {
    const lineas = [""];
    for (const palabra of parrafo.split(" ")) {
      if (`${lineas.at(-1)} ${palabra}`.trim().length > ancho) lineas.push(palabra);
      else lineas[lineas.length - 1] = `${lineas.at(-1)} ${palabra}`.trim();
    }
    return lineas;
  });
}
const parrafo = (lineas, x, y, extra = "") =>
  lineas.map((l, i) => `<text x="${x}" y="${y + i * 20}" ${extra}>${esc(l)}</text>`).join("");

const c = crearConversacion(modeloSimulado(), { anuncio: "urbana-verano" });
let y = 84;
let chat = "";
for (const mensaje of guion) {
  for (const [texto, cliente] of [[mensaje, true], [await responder(c, mensaje), false]]) {
    const lineas = partir(texto, 46);
    const alto = lineas.length * 20 + 20;
    const x = cliente ? 164 : 32;
    chat += `<rect x="${x}" y="${y}" width="372" height="${alto}" rx="12" fill="${cliente ? "#0b7a5a" : "#ffffff"}"/>`
      + parrafo(lineas, x + 14, y + 25, `font-size="14.5" fill="${cliente ? "#ffffff" : "#12211c"}"`);
    y += alto + 10;
  }
}
const altoChat = y + 14;

let fy = 122;
let ficha = "";
for (const [nombre, valor] of resumenParaVendedor(c)) {
  const lineas = partir(valor, 47);
  const alerta = nombre === "Ojo";
  if (alerta) ficha += `<rect x="588" y="${fy - 20}" width="380" height="${lineas.length * 20 + 36}" rx="10" fill="#fff3d6"/>`;
  ficha += `<text x="604" y="${fy}" font-size="13" fill="${alerta ? "#7a4b00" : "#55655f"}">${nombre}</text>`
    + parrafo(lineas, 604, fy + 20, `font-size="15" fill="${alerta ? "#4a2e00" : "#12211c"}" font-weight="600"`);
  fy += lineas.length * 20 + (alerta ? 34 : 32);
}

fy += 34;
let frenos = `<text x="604" y="${fy}" font-size="19" font-weight="700" fill="#12211c">Lo que el código frena</text>`;
fy += 28;
for (const mala of ["La Urbana 400 te queda en $850.000", "Te hago un descuento si pagas hoy"]) {
  const [motivo] = verificar(mala, c);
  frenos += `<text x="604" y="${fy}" font-size="15" fill="#9b2c1f" text-decoration="line-through">${esc(mala)}</text>`;
  const lineas = partir(motivo, 54);
  frenos += parrafo(lineas, 604, fy + 20, 'font-size="13" fill="#55655f"');
  fy += lineas.length * 20 + 32;
}
const alto = Math.max(altoChat, fy + 24);

writeFileSync(new URL("../img/conversacion.svg", import.meta.url),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 ${alto}" role="img" aria-label="Conversación de ejemplo, la ficha que recibe el vendedor y dos respuestas que el código frena" font-family="-apple-system,'Segoe UI',Helvetica,Arial,sans-serif">`
  + `<rect width="1000" height="${alto}" rx="16" fill="#dfeae5"/>`
  + `<text x="32" y="50" font-size="19" font-weight="700" fill="#12211c">Lo que ve el cliente</text>${chat}`
  + `<rect x="572" y="24" width="404" height="${alto - 48}" rx="14" fill="#ffffff"/>`
  + `<text x="604" y="66" font-size="19" font-weight="700" fill="#12211c">Lo que recibe el vendedor</text>`
  + `<text x="604" y="90" font-size="13" fill="#55655f">Tienda y datos inventados, modelo simulado</text>${ficha}${frenos}</svg>\n`);
