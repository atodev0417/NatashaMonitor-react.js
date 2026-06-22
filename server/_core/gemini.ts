import {
  GoogleGenerativeAI,
  type GenerationConfig,
  type Schema,
} from "@google/generative-ai";
import { ENV } from "./env";
import type {
  InvokeParams,
  InvokeResult,
  Message,
  MessageContent,
  ResponseFormat,
} from "./llm";

function messageToText(content: Message["content"]): string {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) {
    const part = content as MessageContent;
    if (typeof part === "string") return part;
    if (part.type === "text") return part.text;
    return JSON.stringify(part);
  }
  return content
    .map((part) => {
      if (typeof part === "string") return part;
      if (part.type === "text") return part.text;
      return JSON.stringify(part);
    })
    .join("\n");
}

function resolveResponseFormat(params: InvokeParams): ResponseFormat | undefined {
  return (
    params.responseFormat ??
    params.response_format ??
    (params.outputSchema || params.output_schema
      ? {
          type: "json_schema",
          json_schema: {
            name: (params.outputSchema ?? params.output_schema)!.name,
            schema: (params.outputSchema ?? params.output_schema)!.schema,
            strict: (params.outputSchema ?? params.output_schema)!.strict,
          },
        }
      : undefined)
  );
}

function toGeminiSchema(schema: Record<string, unknown>): Schema {
  return schema as unknown as Schema;
}

function buildGenerationConfig(params: InvokeParams): GenerationConfig {
  const config: GenerationConfig = {};
  const maxTokens = params.max_tokens ?? params.maxTokens;
  if (typeof maxTokens === "number") {
    config.maxOutputTokens = maxTokens;
  }

  const responseFormat = resolveResponseFormat(params);
  if (responseFormat?.type === "json_object") {
    config.responseMimeType = "application/json";
  } else if (responseFormat?.type === "json_schema") {
    config.responseMimeType = "application/json";
    config.responseSchema = toGeminiSchema(responseFormat.json_schema.schema);
  }

  return config;
}

function splitMessages(messages: Message[]) {
  const systemParts: string[] = [];
  const conversation: Array<{ role: "user" | "model"; text: string }> = [];

  for (const message of messages) {
    const text = messageToText(message.content);
    if (message.role === "system") {
      systemParts.push(text);
      continue;
    }
    if (message.role === "assistant") {
      conversation.push({ role: "model", text });
      continue;
    }
    if (message.role === "user") {
      conversation.push({ role: "user", text });
      continue;
    }
    // tool/function messages are folded into user context for compatibility
    conversation.push({ role: "user", text });
  }

  return {
    systemInstruction: systemParts.join("\n\n") || undefined,
    conversation,
  };
}

export async function invokeGemini(params: InvokeParams): Promise<InvokeResult> {
  const apiKey = ENV.geminiApiKey;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured");
  }

  const modelName = params.model ?? ENV.geminiModel;
  const { systemInstruction, conversation } = splitMessages(params.messages);

  if (conversation.length === 0) {
    throw new Error("Gemini invoke requires at least one user message");
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({
    model: modelName,
    systemInstruction,
    generationConfig: buildGenerationConfig(params),
  });

  const last = conversation[conversation.length - 1]!;
  const history = conversation.slice(0, -1).map((entry) => ({
    role: entry.role,
    parts: [{ text: entry.text }],
  }));

  const chat = model.startChat({ history });
  const result = await chat.sendMessage(last.text);
  const response = result.response;
  const text = response.text();

  const usage = response.usageMetadata;

  return {
    id: `gemini-${Date.now()}`,
    created: Math.floor(Date.now() / 1000),
    model: modelName,
    choices: [
      {
        index: 0,
        message: {
          role: "assistant",
          content: text,
        },
        finish_reason: "stop",
      },
    ],
    usage: usage
      ? {
          prompt_tokens: usage.promptTokenCount ?? 0,
          completion_tokens: usage.candidatesTokenCount ?? 0,
          total_tokens: usage.totalTokenCount ?? 0,
        }
      : undefined,
  };
}

export function listGeminiModels() {
  return {
    object: "list",
    data: [
      {
        id: ENV.geminiModel,
        object: "model",
        created: 0,
        owned_by: "google",
      },
      {
        id: "gemini-2.0-flash",
        object: "model",
        created: 0,
        owned_by: "google",
      },
      {
        id: "gemini-1.5-flash",
        object: "model",
        created: 0,
        owned_by: "google",
      },
      {
        id: "gemini-1.5-pro",
        object: "model",
        created: 0,
        owned_by: "google",
      },
    ],
  };
}
