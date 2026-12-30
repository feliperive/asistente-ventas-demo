// Qué hacer cuando alguien deja de responder. No usa el modelo: son reglas.
const HORA = 3_600_000;
export const MAX_SEGUIMIENTOS = 2;

const horaEnChile = (fecha) =>
  Number(new Intl.DateTimeFormat("en-US", { timeZone: "America/Santiago", hour: "numeric", hourCycle: "h23" }).format(fecha));

export function decidirSeguimiento(c, ahora) {
  if (c.noEscribir) return { accion: "nada", motivo: "pidió que no le escriban" };
  if (c.derivada) return { accion: "nada", motivo: "ya lo atiende una persona" };
  if (c.ficha.visita) return { accion: "nada", motivo: "ya tiene una visita agendada" };
  if (!c.ultimaDelCliente) return { accion: "nada", motivo: "nunca escribió" };
  if (c.seguimientos >= MAX_SEGUIMIENTOS) return { accion: "nada", motivo: "ya se le escribió dos veces" };

  const horas = (ahora - c.ultimaDelCliente) / HORA;
  if (horas < (c.seguimientos === 0 ? 3 : 48)) return { accion: "esperar", motivo: "es muy pronto" };
  const h = horaEnChile(ahora);
  if (h < 9 || h >= 20) return { accion: "esperar", motivo: "está fuera de horario" };

  const b = c.ficha.interes && c.tienda.db.prepare("SELECT nombre FROM bicicletas WHERE id = ?").get(c.ficha.interes);
  // WhatsApp solo permite texto libre dentro de las 24 horas desde el último mensaje del cliente.
  return {
    accion: horas < 24 ? "mensaje" : "plantilla",
    texto: `Hola${c.ficha.nombre ? `, ${c.ficha.nombre}` : ""}. ${b ? `¿Sigues mirando la ${b.nombre}?` : "¿Sigues buscando una bicicleta?"} Si quieres, te muestro horarios para probarla.`,
  };
}
