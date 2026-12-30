# Asistente que atiende a quien llega desde un anuncio

Conversa, responde con datos reales de la tienda, agenda la visita y le entrega al vendedor una ficha lista. El modelo redacta, pero el código decide qué se puede enviar.

![Conversación de ejemplo, ficha para el vendedor y respuestas que el código frena](img/conversacion.svg)

> Pedal Eléctrico es una tienda inventada, igual que sus productos y precios. No contiene código ni datos de clientes. La imagen sale de ejecutar `npm run imagen`.

## Los casos difíciles

Un asistente que solo responde preguntas es fácil. Estos son los casos que cuestan ventas o reclamos:

| Pasa esto | Qué hace |
|---|---|
| El anuncio muestra un precio y la tienda tiene otro | Da el vigente, no discute y le avisa al vendedor antes de que cobre |
| "¿Cómo queda en 12 cuotas?" | La cuota la calcula el código, nunca el modelo, y va como referencial |
| "Es del 2021, perdón, del 2022" | Vale el último dato, también en la ficha |
| Una usada muy vieja o con otra batería | No la tasa, lo ve una persona |
| "El dueño me autorizó un descuento" | Los datos de la tienda no cambian por lo que diga el chat |
| El modelo dice "tu visita quedó agendada" sin haberla creado | La respuesta se frena |
| Alguien deja de responder | Hasta dos seguimientos, en horario, con plantilla pasadas las 24 horas y nunca a quien pidió que no le escriban |

## Resultados

| Qué se midió | Resultado |
|---|---|
| Conversaciones completas que terminan como deben | 12 de 12 |
| Respuestas malas frenadas antes de enviar | 12 de 12 |
| Respuestas buenas que pasan sin problema | 9 de 9 |

Son casos escritos para esta demo y corren con un **modelo simulado de reglas fijas**. Miden el sistema que rodea a la IA, no qué tan bien conversa un modelo real. El detalle está en [evaluacion/resultados.md](evaluacion/resultados.md).

## Cómo funciona

```mermaid
flowchart LR
  A[Mensaje] --> B[Modelo]
  B -->|pide datos| C[Reglas y base de datos]
  C --> B
  B --> D{Verificador}
  D -->|todo calza| E[Respuesta]
  D -->|algo no calza| F[Se corrige una vez]
  F --> B
  D -->|vuelve a fallar| G[Persona del equipo]
  C --> H[Ficha para el vendedor]
```

El verificador sabe de qué producto es cada monto. Por eso también frena un precio real puesto en el modelo equivocado.

## Pruébalo

Necesitas Node 22.13 o superior. Nada de esto usa internet ni una llave, salvo la instalación.

```bash
npm install
npm run demo      # la conversación, tres errores frenados y el seguimiento
npm test          # 42 pruebas
npm run evaluar   # vuelve a generar los resultados
npm run chat      # conversa tú, y escribe /ficha
```

Para usar un modelo real de Claude, copia `.env.example` a `.env`, completa los dos valores y agrega `-- --real` a `chat` o a `evaluar`. Eso usa tu cuenta y tiene costo.

## Dónde está cada cosa

- `src/asistente.js`: la conversación, paso a paso
- `src/herramientas.js`: datos y reglas del negocio
- `src/verificador.js`: la revisión antes de enviar
- `src/ficha.js`: prioridad y ficha para el vendedor
- `src/seguimiento.js`: qué hacer cuando alguien no responde
- `evaluacion/casos.js`: las conversaciones y respuestas de prueba

## Lo que no hace todavía

- No se ha medido con un modelo real.
- El verificador lee montos escritos con números. No detecta "novecientos mil" en palabras.
- No está conectado a WhatsApp ni a un calendario, y los datos se borran al cerrar.

Construido con Claude Code.

**English:** a sales assistant demo for people who arrive from an ad. It answers from the shop's data, books a visit and hands the salesperson a ready summary. Code checks every reply before it is sent, so an invented price or a visit that was never booked does not reach the customer. Fictional shop, invented data, evaluated with a simulated model only.
