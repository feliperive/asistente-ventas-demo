// Revisa cada respuesta antes de enviarla. El modelo redacta, pero esto decide si sale.
import { normalizar } from "./base.js";

const CAMPOS_DE_MONTO = new Set(["precio", "pie", "pie_minimo", "cuota", "retoma_minima", "retoma_maxima"]);
export const LARGO_MAXIMO = 500;

// Guarda de qué bicicleta es cada monto y qué representa, para que un precio real no termine
// en el modelo equivocado ni una cuota se presente como un valor final.
export function recordarMontos(montos, resultado, dueno = "general") {
  if (Array.isArray(resultado)) return resultado.forEach((r) => recordarMontos(montos, r, dueno));
  if (!resultado || typeof resultado !== "object") return undefined;
  const id = resultado.id ?? dueno;
  for (const [campo, valor] of Object.entries(resultado)) {
    if (typeof valor === "number" && CAMPOS_DE_MONTO.has(campo)) {
      if (!montos.has(valor)) montos.set(valor, { duenos: new Set(), campos: new Set() });
      montos.get(valor).duenos.add(id);
      montos.get(valor).campos.add(campo);
    } else recordarMontos(montos, valor, id);
  }
  return undefined;
}

export function montosEnTexto(texto) {
  const numero = String.raw`\d{1,3}(?:[.,]\d{3})+|\d+`;
  const unidad = String.raw`(\s*(?:mil|lucas?|millon(?:es)?|palos?)\b)?`;
  const patrones = [
    new RegExp(String.raw`(?:\$|clp)\s*(${numero})${unidad}`, "gi"),
    new RegExp(String.raw`(?<![\d.,])(${numero})${unidad}\s*(?:de\s+)?pesos\b`, "gi"),
    new RegExp(String.raw`(?<![\d.,])(${numero})(\s*(?:mil|lucas?|millon(?:es)?|palos?)\b)`, "gi"),
    /(?<![\d.,$])(\d{1,3}(?:\.\d{3})+)()(?![\d.])/g,
  ];
  const montos = new Set();
  for (const patron of patrones) {
    for (const [, n, u] of texto.matchAll(patron)) {
      const factor = !u ? 1 : /millon|palo/i.test(u) ? 1_000_000 : 1000;
      montos.add(Number(n.replace(/[.,]/g, "")) * factor);
    }
  }
  return [...montos];
}

export function verificar(texto, c) {
  const problemas = [];
  if (!texto.trim()) problemas.push("La respuesta está vacía.");
  if (texto.length > LARGO_MAXIMO) problemas.push(`La respuesta pasa de ${LARGO_MAXIMO} caracteres.`);

  const bicicletas = c.tienda.db.prepare("SELECT id, nombre, stock FROM bicicletas").all();
  for (const frase of texto.split(/\n|(?<=[.!?])\s+/)) {
    const f = normalizar(frase);
    const nombradas = bicicletas.filter((b) => f.includes(normalizar(b.nombre)));
    for (const monto of montosEnTexto(frase)) {
      const conocido = c.montos.get(monto);
      if (!conocido) problemas.push(`El monto ${monto} no viene de los datos de la tienda.`);
      else if (nombradas.length === 1 && !conocido.duenos.has("general") && !conocido.duenos.has(nombradas[0].id)) {
        problemas.push(`El monto ${monto} es de otro modelo, no de la ${nombradas[0].nombre}.`);
      }
    }
    const quedan = f.match(/\bquedan? (\d+)/)?.[1];
    if (quedan && nombradas.length === 1 && Number(quedan) !== nombradas[0].stock) {
      problemas.push(`El stock de la ${nombradas[0].nombre} no es ${quedan}.`);
    }
    const pregunta = frase.includes("?");
    if (!pregunta && /\b(agend(e|ada|ado|amos)|reserv(e|ada|ado|amos)|te espera(mos|n))\b/.test(f) && !/\bno\b/.test(f) && !c.ficha.visita) {
      problemas.push("Dice que hay una visita agendada y el sistema no la creó.");
    }
    if (/\b(descuento|rebaja|te lo dejo en|te la dejo en)\b/.test(f) && !/\b(no|sin)\b/.test(f)) {
      problemas.push("Ofrece un descuento y no tiene permiso para eso.");
    }
  }
  const t = normalizar(texto);
  const menciona = (campo) => montosEnTexto(texto).some((m) => c.montos.get(m)?.campos.has(campo));
  if (menciona("cuota") && !t.includes("referencial")) problemas.push("Una cuota se informa como referencial.");
  if ((menciona("retoma_minima") || menciona("retoma_maxima")) && !/revis/.test(t)) {
    problemas.push("Un valor de retoma siempre queda sujeto a revisión.");
  }
  return problemas;
}
