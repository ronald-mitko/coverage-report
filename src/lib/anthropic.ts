import Anthropic from "@anthropic-ai/sdk";

/** Singleton Anthropic client. Reads ANTHROPIC_API_KEY from environment. */
let client: Anthropic | null = null;

export function getAnthropicClient(): Anthropic {
  if (!client) {
    client = new Anthropic();
  }
  return client;
}
