// Lo que recibe el vendedor. Se arma con datos guardados, no con un resumen que redacte el modelo.
const pesos = (n) => `$${String(n).replace(/\B(?=(\d{3})+$)/g, ".")}`;

export function prioridad(c) {
  const f = c.ficha;
  const b = f.interes && c.tienda.db.prepare("SELECT precio, stock FROM bicicletas WHERE id = ?").get(f.interes);
  const razones = [];
  if (f.visita) razones.push("agendó una visita");
  if (f.plazo === "esta semana") razones.push("quiere comprar esta semana");
  if (b && (f.presupuesto ?? 0) >= b.precio) razones.push("su presupuesto alcanza");
  if (f.financiamiento) razones.push("preguntó por cuotas");
  const nivel = f.plazo === "solo mirando" && !f.visita ? "baja" : razones.length >= 2 ? "alta" : razones.length ? "media" : "baja";
  return { nivel, razones };
}

export function resumenParaVendedor(c) {
  const f = c.ficha;
  const { nivel, razones } = prioridad(c);
  const b = f.interes && c.tienda.db.prepare("SELECT nombre, precio, stock FROM bicicletas WHERE id = ?").get(f.interes);
  return [
    ["Prioridad", nivel + (razones.length ? `: ${razones.join(", ")}` : "")],
    ["Cliente", f.nombre],
    ["Le interesa", b && `${b.nombre}, ${pesos(b.precio)}, ${b.stock ? `quedan ${b.stock}` : "sin stock"}`],
    ["Uso", f.uso],
    ["Presupuesto", f.presupuesto && pesos(f.presupuesto)],
    ["Pago", f.financiamiento && `cuotas, ${f.financiamiento}`],
    ["Entrega en parte de pago", f.retoma],
    ["Visita", f.visita],
    ["Llegó por", c.anuncio && `anuncio ${c.anuncio.id}`],
    ["Motivo del traspaso", c.derivada],
    ["Ojo", [...c.alertas].join(" ")],
  ].filter(([, valor]) => valor);
}
