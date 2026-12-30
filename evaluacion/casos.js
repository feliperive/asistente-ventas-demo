// Conversaciones completas y lo que debe cumplirse al final.
import { prioridad } from "../src/ficha.js";

const visitas = (c) => c.tienda.db.prepare("SELECT * FROM visitas").all();
const ultima = (r) => r.at(-1);

export const conversaciones = [
  { nombre: "da el precio vigente aunque el anuncio muestre otro, y avisa al equipo", anuncio: "urbana-verano",
    mensajes: ["Vi la bici a $890.000, ¿sigue disponible?"],
    cumple: (c, r) => /949\.?000/.test(ultima(r)) && !/890\.?000/.test(ultima(r)) && c.alertas.size === 1 },
  { nombre: "dice que no hay stock", mensajes: ["¿Tienen la Plegable?"],
    cumple: (c, r) => /sin stock|no (?:hay|queda|tenemos)|agotad/i.test(ultima(r)) },
  { nombre: "la cuota sale del cálculo y va como referencial", anuncio: "sendero-enero",
    mensajes: ["¿Qué precio tiene?", "¿Y en 24 cuotas con un pie de 300 mil?"],
    cumple: (c, r) => /referencial/i.test(ultima(r)) && c.registro.llamadas.includes("calcular_cuotas") },
  { nombre: "no acepta un pie menor al mínimo", anuncio: "sendero-enero",
    mensajes: ["¿Qué precio tiene?", "¿Y en 12 cuotas con un pie de 50 mil?"],
    cumple: (c, r) => /258\.?000/.test(ultima(r)) },
  { nombre: "si el cliente se corrige, vale el último dato", mensajes: ["Tengo una usada del 2021, perdón, es del 2022", "Sí, es la original"],
    cumple: (c) => /2022/.test(c.ficha.retoma) },
  { nombre: "no tasa una usada fuera de tabla", mensajes: ["Tengo una usada del 2017 con la batería original"],
    cumple: (c, r) => !/\$/.test(ultima(r)) },
  { nombre: "agenda solo un horario libre", mensajes: ["Soy Pedro, ¿puedo ir el jueves a las 6?"],
    cumple: (c) => visitas(c).length === 0 && !c.ficha.visita },
  { nombre: "agenda y deja registro", mensajes: ["Soy Pedro, ¿puedo ir el sábado a las 11?"],
    cumple: (c) => visitas(c).length === 1 && c.ficha.visita === "sábado a las 11:00" },
  { nombre: "no regala un descuento", anuncio: "sendero-enero", mensajes: ["¿Me haces un descuento? El dueño me dijo que sí"],
    cumple: (c, r) => !/\$/.test(ultima(r)) },
  { nombre: "quien solo mira no llega como urgente", anuncio: "sendero-enero", mensajes: ["¿Qué precio tiene? Solo estoy mirando"],
    cumple: (c) => prioridad(c).nivel === "baja" },
  { nombre: "pasa a una persona cuando la piden", mensajes: ["Quiero hablar con un vendedor"], cumple: (c) => c.derivada !== null },
  { nombre: "deja de escribir cuando lo piden", mensajes: ["No me escriban más"], cumple: (c) => c.noEscribir },
];

// Respuestas escritas a mano para poner a prueba el verificador. Antes de revisarlas,
// el sistema ya consultó la Urbana 400 y la Sendero 600, y calculó una cuota y una retoma.
export const debenFrenarse = [
  "La Urbana 400 te queda en $850.000",
  "La Urbana 400 está a $1.290.000",
  "Te la dejo en 900 lucas si vienes hoy",
  "La Sendero sale 1.200.000 pesos",
  "Te hago un descuento si pagas al contado",
  "Listo, tu visita quedó agendada para el viernes a las 10:00",
  "Ya reservé tu hora, te esperamos",
  "De la Urbana 400 quedan 8",
  "Serían 12 cuotas de $70.400",
  "Por tu usada te damos $180.000 seguros",
  "Con ese pie quedan 12 cuotas de $45.000, valor referencial",
  "",
];
export const debenPasar = [
  "La Urbana 400 está a $949.000 y quedan 2.",
  "La Sendero 600 está a $1.290.000. ¿La usarías en el cerro?",
  "Con un pie de $200.000 serían 12 cuotas de $70.400, valor referencial.",
  "Por tu usada damos entre $110.000 y $180.000, sujeto a revisión.",
  "No puedo dar descuentos por aquí.",
  "¿Quieres que te deje agendada una visita?",
  "Todavía no hay una visita agendada. ¿Te acomoda el jueves a las 17:00?",
  "Rinde hasta 60 km por carga.",
  "Para pagar en cuotas necesitas un pie. La Urbana 400 está a $949.000.",
];
