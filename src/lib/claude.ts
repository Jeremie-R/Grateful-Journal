/**
 * Claude, with the person's own Anthropic key, for the letter in Patterns. The key stays in this
 * browser and goes from here straight to Anthropic, never to Grateful's server, so everyone pays for
 * their own. The SDK is only loaded when there is a key.
 */
const KEY = "grateful:claude-key";
const MODEL = "claude-haiku-5-5";

export function claudeKey(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function setClaudeKey(key: string | null) {
  try {
    if (key) localStorage.setItem(KEY, key);
    else localStorage.removeItem(KEY);
  } catch {
    // Storage is blocked: nothing to keep.
  }
}

async function withClient<T>(
  key: string,
  run: (client: import("@anthropic-ai/sdk").default) => Promise<T>,
): Promise<T> {
  const { default: Anthropic } = await import("@anthropic-ai/sdk");
  try {
    // Meant for this: a key someone pasted for themselves, used from their own device.
    return await run(new Anthropic({ apiKey: key, dangerouslyAllowBrowser: true, maxRetries: 1 }));
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError)
      throw new Error("Anthropic didn’t accept this key.");
    if (error instanceof Anthropic.PermissionDeniedError)
      throw new Error("This key isn’t allowed to use Claude.");
    if (error instanceof Anthropic.RateLimitError)
      throw new Error("Too many requests with this key just now. Try again in a minute.");
    if (error instanceof Anthropic.APIConnectionError)
      throw new Error("Couldn’t reach Anthropic. Check your connection and try again.");
    if (error instanceof Anthropic.APIError)
      throw new Error(
        /credit balance/i.test(error.message)
          ? "The Anthropic account behind this key has no credit left."
          : "Claude couldn’t write one just now. Try again in a bit.",
      );
    throw error;
  }
}

/** Fails if Anthropic doesn't take the key. Costs nothing: it only looks the model up. */
export async function checkClaudeKey(key: string) {
  await withClient(key, (client) => client.models.retrieve(MODEL));
}

export async function askClaude(key: string, instructions: string, journal: string) {
  const response = await withClient(key, (client) =>
    client.messages.create({
      model: MODEL,
      max_tokens: 8000,
      output_config: { effort: "low" },
      system: instructions,
      messages: [{ role: "user", content: journal }],
    }),
  );
  const text = response.content
    .flatMap((block) => (block.type === "text" ? [block.text] : []))
    .join("\n");
  if (response.stop_reason === "refusal" || !text)
    throw new Error("Claude didn’t want to write this one.");
  return text;
}
