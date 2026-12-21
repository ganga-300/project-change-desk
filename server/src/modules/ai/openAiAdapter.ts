import OpenAI, { APIConnectionTimeoutError, APIError, AuthenticationError, RateLimitError } from 'openai';
import {
  AiProviderError,
  parseAiResponse,
  type ChangeDetectionInput,
  type ChangeDetectionProvider,
  type ChangeDetectionResult,
} from './changeDetection';
import { buildUserPrompt, SYSTEM_PROMPT } from './prompt';

export interface OpenAiAdapterOptions {
  apiKey?: string;
  baseURL?: string;
  model: string;
  timeoutMs: number;
  reasoningEffort?: 'low' | 'medium' | 'high';
}

/**
 * Adapter pattern: wraps the OpenAI SDK (and any OpenAI-compatible API such as Groq or Gemini,
 * selected purely by AI_BASE_URL) behind ChangeDetectionProvider, translating SDK errors
 * into AiProviderError kinds the workflow understands.
 */
export class OpenAiChangeDetectionAdapter implements ChangeDetectionProvider {
  readonly name = 'openai-compatible';
  private readonly client: OpenAI | null;

  constructor(private readonly options: OpenAiAdapterOptions) {
    this.client = options.apiKey
      ? new OpenAI({
          apiKey: options.apiKey,
          baseURL: options.baseURL,
          timeout: options.timeoutMs,
          maxRetries: 1, // one automatic retry for transient network/5xx errors
        })
      : null;
  }

  async detectChanges(input: ChangeDetectionInput): Promise<ChangeDetectionResult> {
    if (!this.client) {
      throw new AiProviderError('NOT_CONFIGURED', 'AI provider is not configured (AI_API_KEY missing)');
    }

    let completion;
    try {
      completion = await this.client.chat.completions.create({
        model: this.options.model,
        temperature: 0,
        max_tokens: 4000, // caps cost per comparison (includes reasoning tokens on reasoning models)
        ...(this.options.reasoningEffort ? { reasoning_effort: this.options.reasoningEffort } : {}),
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: buildUserPrompt(input) },
        ],
      });
    } catch (err) {
      throw translateError(err, this.options.timeoutMs);
    }

    const raw = completion.choices[0]?.message?.content;
    if (!raw) throw new AiProviderError('INVALID_RESPONSE', 'AI returned an empty response');

    return {
      changes: parseAiResponse(raw),
      model: completion.model ?? this.options.model,
      usage: completion.usage
        ? { promptTokens: completion.usage.prompt_tokens, completionTokens: completion.usage.completion_tokens }
        : undefined,
    };
  }
}

function translateError(err: unknown, timeoutMs: number): AiProviderError {
  if (err instanceof APIConnectionTimeoutError) {
    return new AiProviderError('TIMEOUT', `AI request timed out after ${timeoutMs / 1000}s`);
  }
  if (err instanceof RateLimitError) return new AiProviderError('RATE_LIMITED', 'AI provider rate limit reached; retry shortly');
  if (err instanceof AuthenticationError) return new AiProviderError('NOT_CONFIGURED', 'AI provider rejected the API key');
  if (err instanceof APIError) return new AiProviderError('PROVIDER_ERROR', `AI provider error (${err.status ?? 'network'})`);
  return new AiProviderError('PROVIDER_ERROR', 'AI provider request failed');
}
