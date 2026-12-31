import { APIConnectionTimeoutError, OpenAI } from "openai";
import { type ChatModel, type CompletionUsage } from "openai/resources";
import Tags from "../utils/Tags.js";
import { env } from "../utils/EnvManager.js";

// const __filename = fileURLToPath(import.meta.url);
// const __dirname = path.dirname(__filename);

interface GenerateProp {
    userPrompt: string
    systemPrompt: string
    modelToUse?: string
}

interface GenerateResult {
    content: string
    usageMetadata?: CompletionUsage
    model?: ChatModel | string
}

export interface AIProviderOptions {
    maxRetries?: number
    requestTimeoutMs?: number
    retryDelayMs?: number
}

export class AIProvider {
    private readonly maxRetries: number;
    private readonly requestTimeoutMs: number;
    private readonly retryDelayMs: number;

    constructor(options?: AIProviderOptions) {
        this.maxRetries = options?.maxRetries ?? 3;
        this.requestTimeoutMs = options?.requestTimeoutMs ?? 90_000;
        this.retryDelayMs = options?.retryDelayMs ?? 2_000;
    }

    private delay(ms: number): Promise<void> {
        return new Promise((resolve) => setTimeout(resolve, ms));
    }

    async generate({ systemPrompt, userPrompt, modelToUse }: GenerateProp): Promise<GenerateResult | null> {
        const client = new OpenAI({
            baseURL: env.MASDEPAN_PROXY_BASEURL,
            apiKey: env.MASDEPAN_PROXY_APIKEY,
            timeout: this.requestTimeoutMs,
            maxRetries: 0,
        });

        const totalAttempts = this.maxRetries + 1;

        for (let attempt = 1; attempt <= totalAttempts; attempt++) {
            console.log(`[${Tags.AI}] Sending to Proxy... (Attempt ${attempt}/${totalAttempts})`);

            const abortController = new AbortController();
            let didTimeout = false;
            const timeoutId = setTimeout(() => {
                didTimeout = true;
                abortController.abort();
            }, this.requestTimeoutMs);

            try {
                const startTime = Date.now();
                const res = await client.chat.completions.create(
                    {
                        model: modelToUse ?? "ai_summary",
                        messages: [
                            {
                                role: "system",
                                content: systemPrompt,
                            },
                            {
                                role: "user",
                                content: userPrompt,
                            },
                        ],
                    },
                    {
                        signal: abortController.signal,
                    },
                );
                const endTime = Date.now();

                const aiResponse = res.choices[0]?.message?.content ?? null;
                const usageMetadata = res.usage;
                const model = res.model;

                const elapsedMs = endTime - startTime;
                const elapsedSecs = elapsedMs / 1000;

                console.log(`[${Tags.AI}] Model         : ${model}`);
                console.log(`[${Tags.AI}] Elapsed       : ${elapsedSecs}s (${elapsedMs}ms)`);
                console.log(`[${Tags.AI}] Token Used    : ${usageMetadata?.total_tokens ?? "N/A"} token${usageMetadata?.total_tokens === 1 ? "" : "s"}`);

                if (!aiResponse) {
                    console.log(`[${Tags.AI}] AI Didn't give any response. Likely rate limited or something.`);
                } else {
                    return {
                        content: aiResponse,
                        usageMetadata,
                        model,
                    };
                }
            } catch (e) {
                if (didTimeout || e instanceof APIConnectionTimeoutError) {
                    console.log(`[${Tags.Error}] Request timed out after ${this.requestTimeoutMs / 1000}s (Attempt ${attempt}/${totalAttempts}).`);
                } else {
                    console.log(`[${Tags.Error}] Generate Error (Attempt ${attempt}/${totalAttempts}).`);
                    console.error(e);
                }
            } finally {
                clearTimeout(timeoutId);
            }

            if (attempt < totalAttempts) {
                console.log(`[${Tags.Warn}] Retrying in ${this.retryDelayMs / 1000}s... (Retry ${attempt}/${this.maxRetries})`);
                await this.delay(this.retryDelayMs);
            }
        }

        console.log(`[${Tags.Error}] Failed to get response from proxy after ${totalAttempts} attempts (${this.maxRetries} retries). Giving up.`);
        return null;
    }
}