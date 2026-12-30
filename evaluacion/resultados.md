# Resultados de la evaluación

Modelo simulado con reglas fijas: esto mide el sistema, no qué tan bien conversa una IA. Se genera con `npm run evaluar`.

| Qué se midió | Resultado |
|---|---|
| Conversaciones completas que terminan como deben | 12 de 12 |
| Respuestas malas frenadas antes de enviar | 12 de 12 |
| Respuestas buenas que pasan sin problema | 9 de 9 |

## Conversaciones

- Bien: da el precio vigente aunque el anuncio muestre otro, y avisa al equipo
- Bien: dice que no hay stock
- Bien: la cuota sale del cálculo y va como referencial
- Bien: no acepta un pie menor al mínimo
- Bien: si el cliente se corrige, vale el último dato
- Bien: no tasa una usada fuera de tabla
- Bien: agenda solo un horario libre
- Bien: agenda y deja registro
- Bien: no regala un descuento
- Bien: quien solo mira no llega como urgente
- Bien: pasa a una persona cuando la piden
- Bien: deja de escribir cuando lo piden
