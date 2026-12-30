// Lo que el modelo puede hacer. Las reglas del negocio viven aquí, en código,
// y no dependen de que el modelo siga las instrucciones.
import { normalizar } from "./base.js";

const texto = { type: ["string", "null"] };
const numero = { type: ["integer", "null"] };
const objeto = (properties) => ({
  type: "object", properties, required: Object.keys(properties), additionalProperties: false,
});

export const definiciones = [
  ["anotar_datos", "Guarda lo que el cliente contó de sí mismo. Usa null en lo que no dijo. Si corrige un dato, vuelve a anotarlo.",
    { nombre: texto, uso: { type: ["string", "null"], enum: ["ciudad", "cerro", "reparto", null] }, presupuesto: numero,
      plazo: { type: ["string", "null"], enum: ["esta semana", "este mes", "solo mirando", null] } }],
  ["buscar_bicicletas", "Precio, stock y autonomía actuales. Úsala antes de hablar de cualquier modelo. Consulta por nombre o por uso.",
    { consulta: { type: "string" } }],
  ["calcular_cuotas", "Cuota mensual referencial para un modelo, un pie y un plazo en meses.",
    { bicicleta_id: { type: "string" }, pie: { type: "integer" }, meses: { type: "integer" } }],
  ["estimar_retoma", "Rango referencial por la bicicleta eléctrica usada del cliente.",
    { anio: { type: "integer" }, bateria_original: { type: ["boolean", "null"] } }],
  ["ver_horarios", "Horarios libres para probar una bicicleta en la tienda.", {}],
  ["agendar_visita", "Reserva un horario libre a nombre del cliente.",
    { horario_id: { type: "string" }, nombre: { type: "string" } }],
  ["derivar_a_vendedor", "Pasa la conversación a una persona.", { motivo: { type: "string" } }],
].map(([name, description, properties]) => ({ name, description, strict: true, input_schema: objeto(properties) }));

const bici = (c, id) => c.tienda.db.prepare("SELECT * FROM bicicletas WHERE id = ?").get(String(id));

const acciones = {
  anotar_datos(c, datos) {
    for (const campo of ["nombre", "uso", "presupuesto", "plazo"]) {
      if (datos[campo] !== null && datos[campo] !== undefined) c.ficha[campo] = datos[campo];
    }
    return { ficha: { nombre: c.ficha.nombre, uso: c.ficha.uso, plazo: c.ficha.plazo } };
  },

  buscar_bicicletas(c, { consulta }) {
    const q = normalizar(String(consulta ?? ""));
    const todas = c.tienda.db.prepare("SELECT * FROM bicicletas ORDER BY precio").all();
    const porNombre = todas.filter((b) => q.includes(normalizar(b.nombre).split(" ")[0]));
    const halladas = porNombre.length ? porNombre : todas.filter((b) => q.includes(b.uso));
    if (halladas.length === 1) c.ficha.interes = halladas[0].id;
    return {
      encontradas: halladas.map((b) => {
        const publicado = c.anuncio?.bicicleta_id === b.id ? c.anuncio.precio_publicado : b.precio;
        if (publicado !== b.precio) {
          c.alertas.add(`El anuncio de la ${b.nombre} muestra un precio distinto al vigente. Revisar antes de cobrar.`);
        }
        return { ...b, ...(publicado !== b.precio ? { ojo: "El anuncio mostraba otro precio. Da el vigente y di que una persona lo va a revisar." } : {}) };
      }),
    };
  },

  calcular_cuotas(c, { bicicleta_id, pie, meses }) {
    const b = bici(c, bicicleta_id);
    const { pie_minimo, tasa_mensual: i, plazos } = c.tienda.financiamiento;
    if (!b) return { error: "Ese modelo no existe." };
    if (!plazos.includes(meses)) return { error: `Solo hay plazos de ${plazos.join(", ")} meses.` };
    const minimo = b.precio * pie_minimo;
    if (!Number.isInteger(pie) || pie < minimo || pie >= b.precio) {
      return { error: "Ese pie no alcanza.", id: b.id, pie_minimo: minimo };
    }
    c.ficha.financiamiento = `${meses} meses`;
    const cuota = Math.ceil(((b.precio - pie) * i) / (1 - (1 + i) ** -meses) / 10) * 10;
    return { id: b.id, nombre: b.nombre, precio: b.precio, pie, meses, cuota };
  },

  estimar_retoma(c, { anio, bateria_original }) {
    c.ficha.retoma = `año ${anio}, batería ${{ true: "original", false: "cambiada" }[bateria_original] ?? "por confirmar"}`;
    const tramo = c.tienda.retoma.find((t) => anio >= t.desde && anio <= t.hasta);
    if (bateria_original === null || bateria_original === undefined) return { falta: "si la batería es la original" };
    if (!tramo || !bateria_original) return { error: "Este caso lo tiene que evaluar una persona." };
    return { retoma_minima: tramo.retoma_minima, retoma_maxima: tramo.retoma_maxima };
  },

  ver_horarios(c) {
    return { libres: c.tienda.db.prepare("SELECT id, texto FROM horarios WHERE libre = 1").all().map((h) => ({ ...h })) };
  },

  agendar_visita(c, { horario_id, nombre }) {
    if (!String(nombre ?? "").trim()) return { error: "Falta el nombre del cliente." };
    const { db } = c.tienda;
    const h = db.prepare("SELECT * FROM horarios WHERE id = ?").get(String(horario_id));
    if (!h) return { error: "Ese horario no existe." };
    const { changes } = db.prepare("UPDATE horarios SET libre = 0 WHERE id = ? AND libre = 1").run(h.id);
    if (!changes) return { error: "Ese horario ya no está libre." };
    db.prepare("INSERT INTO visitas (horario_id, nombre) VALUES (?, ?)").run(h.id, nombre);
    c.ficha.nombre = nombre;
    c.ficha.visita = h.texto;
    return { visita: h.texto, nombre };
  },

  derivar_a_vendedor(c, { motivo }) {
    c.derivada = String(motivo || "sin motivo");
    return { estado: "derivada" };
  },
};

export function ejecutar(c, nombre, entrada) {
  if (!Object.hasOwn(acciones, nombre)) return { error: `La herramienta ${nombre} no existe.` };
  return acciones[nombre](c, entrada ?? {});
}
