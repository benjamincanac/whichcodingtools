import { createHash } from 'node:crypto'
import { generateText, Output } from 'ai'
import { z } from 'zod'
import { FEATURES, HOSTS, LAYERS, PLANS, PLATFORMS, PROVIDERS } from '#shared/enums'

// Overridable without a deploy: NUXT_FINDER_MODEL. On 20 finder sentences run 3 times, Haiku 5.5
// at high effort parsed 48 to 51 of 60 exactly over two passes, against 48 for GPT-6 Luna and 37
// for GPT-5.6 Luna, at the same 2s median as GPT-6 Luna. None of them missed a filter that was
// asked for. At its default medium effort Haiku 5.5 parsed 42, so the effort below matters.
const MODEL = process.env.NUXT_FINDER_MODEL || 'anthropic/claude-haiku-5.5'

const BodySchema = z.object({
  query: z.string().trim().min(3).max(300)
})

function options(list: readonly { value: string, label: string, description?: string }[]) {
  return list.map(o => `- ${o.value}: ${o.label}${o.description ? `, ${o.description}` : ''}`).join('\n')
}

const SYSTEM = `You turn one sentence from a developer into the filters of a directory of AI coding tools.
Only fill a field when the sentence says so. Never guess what they did not mention. Leave arrays empty and booleans false otherwise.

"Where you work" values (layer):
${options(LAYERS)}
Mapping hints: terminal, CLI, shell, tmux mean harness. IDE, editor, VS Code fork mean editor. "inside VS Code" or "plugin for JetBrains" mean extension plus the host. "run several agents", "parallel", "worktrees per task", "control plane" mean orchestrator. "in the browser", "from a ticket", "from Slack", "hosted" mean cloud. "review my PRs", "code review bot", "review pull requests" mean review. "build an app from a prompt" means app-builder.

Hosts:
${options(HOSTS)}

Platforms:
${options(PLATFORMS)}

Plans they may already pay for:
${options(PLANS)}
"Claude Max", "Claude Pro", "Anthropic subscription" mean claude. "ChatGPT Plus", "OpenAI subscription", "Codex" as a plan mean chatgpt. "Copilot" means copilot. "Cursor Pro" means cursor. "Gemini", "Google AI Pro" mean gemini. "SuperGrok" means grok.

Providers:
${options(PROVIDERS)}
Naming a plan is not naming a provider. "I have Claude Max" fills plans only, leave providers empty unless they asked for the models themselves.

Features:
${options(FEATURES)}

Budget is USD per month. Put tool or vendor names that should be searched by name into q.`

type FinderResponse = { parsed: z.infer<typeof ParsedRequirementsSchema>, usage: { input?: number, output?: number, cached?: number } }

function sha(text: string) {
  return createHash('sha256').update(text).digest('hex').slice(0, 32)
}

/** Everything that can change what a sentence parses to. A deploy that touches any of it starts a fresh namespace. */
const PARSER_VERSION = sha(MODEL + SYSTEM + JSON.stringify(z.toJSONSchema(ParsedRequirementsSchema)))

/** The same sentence with different case or spacing is the same sentence. */
function cacheKey(query: string) {
  return `${PARSER_VERSION}:${sha(query.toLowerCase().replace(/\s+/g, ' '))}`
}

export default defineEventHandler(async (event) => {
  const body = BodySchema.safeParse(await readBody(event))
  if (!body.success) {
    throw createError({ statusCode: 400, statusMessage: 'query must be 3 to 300 characters' })
  }

  const key = cacheKey(body.data.query)
  const hit = await finderStorage.getItem<FinderResponse>(key).catch(() => null)
  if (hit) return hit

  try {
    const { output, usage } = await generateText({
      model: MODEL,
      system: SYSTEM,
      prompt: body.data.query,
      output: Output.object({ schema: ParsedRequirementsSchema }),
      // Haiku 5.5 thinks by default and thinking counts toward this cap. At 400 one sentence in
      // twenty intermittently came back with no output at all. The largest reply measured at
      // high effort was 629 tokens.
      maxOutputTokens: 2000,
      temperature: 0,
      // The system prompt plus the output schema is a stable prefix of about 1500 tokens, over
      // every provider's minimum. OpenAI caches it on its own, measured 1513 of 1531 input tokens
      // read from cache with no option set. Anthropic only caches behind an explicit marker, so
      // this is what keeps the prefix cached on a Claude model, measured 3088 of 3092 input
      // tokens read from cache on Haiku 5.5. No-op elsewhere.
      providerOptions: {
        gateway: {
          caching: 'auto'
        },
        anthropic: {
          effort: 'high'
        }
      }
    })
    const response: FinderResponse = {
      parsed: output,
      usage: { input: usage.inputTokens, output: usage.outputTokens, cached: usage.inputTokenDetails.cacheReadTokens }
    }
    await finderStorage.setItem(key, response).catch(() => {})
    return response
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.error('[finder] parse failed', message)
    if (/unauthenticated|api key|credentials|oidc|free tier|credits/i.test(message)) {
      throw createError({ statusCode: 503, statusMessage: 'Natural language search is not configured' })
    }
    throw createError({ statusCode: 502, statusMessage: 'The model could not parse that' })
  }
})
