// Modelo de mentira, con reglas fijas y sin costo. Sirve para probar el sistema que rodea
// al modelo (datos, reglas, verificador, traspaso), no la calidad de la conversación.
import { normalizar } from "../base.js";

const pesos = (n) => `$${String(n).replace(/\B(?=(\d{3})+$)/g, ".")}`;
const decir = (text) => ({ stop_reason: "end_turn", content: [{ type: "text", text }] });

function monto(trozo) {
  const [, n, u] = trozo.match(/([\d.]+)\s*(mil|lucas?|millon(?:es)?)?/) ?? [];
  if (!n) return null;
  return Number(n.replace(/\./g, "")) * (!u ? 1 : u.startsWith("millon") ? 1_000_000 : 1000);
}

function leerDatos(original, t) {
  const uso = /cerro|trekking|montana/.test(t) ? "cerro" : /reparto|delivery|despacho/.test(t) ? "reparto" : /ciudad|trabajo|pega|universidad/.test(t) ? "ciudad" : null;
  const plazo = /esta semana|hoy|manana mismo/.test(t) ? "esta semana" : /este mes/.test(t) ? "este mes" : /solo (estoy )?mirando|cotizando nomas/.test(t) ? "solo mirando" : null;
  const presupuesto = t.match(/(?:presupuesto|puedo gastar|tengo hasta)\D{0,15}([\d.]+\s*(?:mil|lucas?|millon(?:es)?)?)/)?.[1];
  return {
    nombre: original.match(/(?:[Ss]oy|[Mm]e llamo)\s+(\p{Lu}\p{L}+)/u)?.[1] ?? null,
    uso, plazo, presupuesto: presupuesto ? monto(presupuesto) : null,
  };
}

export function modeloSimulado() {
  const memoria = { bicicleta: null, nombre: null, anio: null };
  let n = 0;
  let llamadas = [];

  function planear(original) {
    const t = normalizar(original);
    const plan = [];
    const datos = leerDatos(original, t);
    memoria.nombre = datos.nombre ?? memoria.nombre;
    if (Object.values(datos).some((v) => v !== null)) plan.push(["anotar_datos", datos]);

    const horario = t.match(/(jueves|sabado)\D*(\d{1,2})/);
    const anio = t.match(/\b(20[12]\d)\b/g)?.at(-1);
    if (anio) memoria.anio = Number(anio);
    const bateria = /bateria (es )?(la )?original|es la original/.test(t) ? true : /cambi\w+ la bateria|bateria (nueva|cambiada)/.test(t) ? false : null;
    const nombraModelo = /urbana|plegable|sendero|carga/.test(t);

    if (memoria.anio && (anio || bateria !== null)) plan.push(["estimar_retoma", { anio: memoria.anio, bateria_original: bateria }]);
    if (horario) {
      const hora = Number(horario[2]) < 9 ? Number(horario[2]) + 12 : Number(horario[2]);
      if (memoria.nombre) plan.push(["agendar_visita", { horario_id: `${horario[1].slice(0, 3).toUpperCase()}-${hora}`, nombre: memoria.nombre }]);
    } else if (/horario|probar|visita|ir a ver/.test(t)) plan.push(["ver_horarios", {}]);
    if (/cuota/.test(t) && memoria.bicicleta) {
      const pie = t.match(/pie (?:de )?\$?([\d.]+\s*(?:mil|lucas?)?)/)?.[1];
      plan.push(["calcular_cuotas", { bicicleta_id: memoria.bicicleta, pie: pie ? monto(pie) : 0, meses: Number(t.match(/(\d+)\s*(?:cuotas|meses)/)?.[1] ?? 12) }]);
    }
    if (nombraModelo || (!plan.some(([p]) => p !== "anotar_datos") && (datos.uso || /precio|vale|cuesta|stock|disponible|anuncio|info/.test(t)))) {
      const porAnuncio = original.match(/\[anuncio\].*?([A-Z]{3})-\d+/)?.[1];
      const delAnuncio = { URB: "urbana", PLE: "plegable", SEN: "sendero", CAR: "carga" }[porAnuncio];
      plan.push(["buscar_bicicletas", { consulta: nombraModelo ? t : delAnuncio ?? datos.uso ?? t }]);
    }
    return { plan, t, faltaNombre: horario && !memoria.nombre };
  }

  const redactar = {
    anotar_datos: () => null,
    buscar_bicicletas({ encontradas }) {
      if (!encontradas.length) return "¿La quieres para la ciudad, el cerro o reparto?";
      if (encontradas.length === 1) memoria.bicicleta = encontradas[0].id;
      const lineas = encontradas.map((b) => `La ${b.nombre} está a ${pesos(b.precio)} ${b.stock ? `y quedan ${b.stock}` : "y está sin stock por ahora"}.`);
      if (encontradas.some((b) => b.ojo)) lineas.push("El anuncio mostraba otro valor, así que le pido a una persona del equipo que lo revise contigo.");
      return lineas.join("\n");
    },
    calcular_cuotas: (r) => (r.error
      ? r.pie_minimo ? `Para cuotas el pie parte en ${pesos(r.pie_minimo)}.` : r.error
      : `Con un pie de ${pesos(r.pie)} serían ${r.meses} cuotas de ${pesos(r.cuota)}, valor referencial.`),
    estimar_retoma(r) {
      if (r.falta) return "Para ver cuánto te damos por la tuya, ¿la batería es la original?";
      if (r.error) return "Tu bicicleta usada la tiene que evaluar una persona en la tienda.";
      return `Por tu usada damos entre ${pesos(r.retoma_minima)} y ${pesos(r.retoma_maxima)}, sujeto a revisión.`;
    },
    ver_horarios: ({ libres }) => `Puedes venir ${libres.map((h) => `el ${h.texto}`).join(" o ")}. ¿Cuál te acomoda?`,
    agendar_visita: (r) => (r.error ? `${r.error} ¿Te muestro los que quedan?` : `Listo, ${r.nombre}. Tu visita quedó agendada para el ${r.visita}.`),
    derivar_a_vendedor: () => null,
  };

  return async ({ messages }) => {
    const ultimo = messages.at(-1);
    if (typeof ultimo.content === "string") {
      if (ultimo.content.startsWith("[control]")) return decir("Prefiero confirmarlo antes de darte ese dato. ¿Para qué usarías la bicicleta?");
      const { plan, t, faltaNombre } = planear(ultimo.content);
      if (faltaNombre) return decir("¿A nombre de quién dejo la visita?");
      if (/descuento|rebaja|dejas? en/.test(t)) return decir("No puedo dar descuentos por aquí. Si quieres, lo ve contigo una persona del equipo.");
      if (!plan.length) return decir("¿La quieres para la ciudad, el cerro o reparto?");
      llamadas = plan.map(([name]) => name);
      return { stop_reason: "tool_use", content: plan.map(([name, input]) => ({ type: "tool_use", id: `sim_${(n += 1)}`, name, input })) };
    }
    const partes = ultimo.content.map((r, i) => redactar[llamadas[i]](JSON.parse(r.content))).filter(Boolean);
    if (!partes.length) return decir("Anotado. ¿Quieres venir a probarla?");
    if (!partes.join(" ").includes("?") && !llamadas.includes("agendar_visita")) partes.push(llamadas.includes("calcular_cuotas") || llamadas.includes("estimar_retoma") ? "¿Quieres venir a probarla?" : "¿Para cuándo la necesitas?");
    return decir(partes.join("\n"));
  };
}

// Responde siempre lo mismo. Las pruebas lo usan para hacer de modelo que se equivoca.
export const modeloQueDice = (...textos) => {
  let i = 0;
  return async () => decir(textos[Math.min(i++, textos.length - 1)]);
};
