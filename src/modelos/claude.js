// Modelo real. Usa la llave y el modelo que indiques en las variables de entorno.
export async function modeloClaude() {
  const model = process.env.ANTHROPIC_MODEL;
  if (!model) throw new Error("Falta ANTHROPIC_MODEL. Copia .env.example a .env y complétalo.");
  const { default: Anthropic } = await import("@anthropic-ai/sdk");
  const cliente = new Anthropic();
  return ({ system, tools, messages }) =>
    cliente.messages.create({
      model,
      max_tokens: 16000,
      system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
      tools,
      messages,
    });
}
