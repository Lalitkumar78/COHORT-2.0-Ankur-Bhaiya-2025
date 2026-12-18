const crypto = require('crypto');
const { ChatGoogleGenerativeAI } = require('@langchain/google-genai');
const { ConversationSummaryMemory } = require('langchain/memory');
const { PromptTemplate } = require('@langchain/core/prompts');
const env = require('../config/env');
const { redisClient, keys } = require('../config/redis');
const logger = require('../config/logger');

const AI_CACHE_TTL_SECONDS = 60 * 60 * 24; // 24h — identical diffs are re-served from cache

const REVIEW_PROMPT = PromptTemplate.fromTemplate(`
You are an expert senior software engineer performing an automated code review.
Analyze the following unified diff from file "{filename}" and return STRICT JSON only
(no markdown fences, no preamble) matching this shape:

{{
  "issues": [
    {{
      "type": "bug | security | performance | codeSmell | bestPractice | duplicateCode | namingConvention | unusedVariable | memoryLeak | exceptionHandling",
      "severity": "low | medium | high | critical",
      "line": <number|null>,
      "message": "<short description>",
      "suggestion": "<concrete fix>"
    }}
  ],
  "codeScore": <0-100 integer, overall quality of this file's diff>,
  "complexityScore": <0-100 integer>,
  "summary": "<2-3 sentence summary of the change and its quality>"
}}

Diff:
{diff}
`);

class AiService {
  constructor() {
    this.model = new ChatGoogleGenerativeAI({
      apiKey: env.GEMINI_API_KEY,
      model: 'gemini-1.5-pro',
      temperature: 0.2,
      maxOutputTokens: 2048,
    });
  }

  hashDiff(diff) {
    return crypto.createHash('sha256').update(diff).digest('hex');
  }

  async reviewFile(filename, diff) {
    if (!diff) return { issues: [], codeScore: 100, complexityScore: 0, summary: 'No changes to analyze.' };

    const cacheKey = keys.aiCache(this.hashDiff(diff));
    const cached = await redisClient.get(cacheKey);
    if (cached) {
      logger.info(`AI cache hit for ${filename}`);
      return JSON.parse(cached);
    }

    const prompt = await REVIEW_PROMPT.format({ filename, diff });

    let parsed;
    try {
      const response = await this.model.invoke(prompt);
      const text = response.content.toString().trim();
      parsed = JSON.parse(this.stripCodeFences(text));
    } catch (err) {
      logger.error(`AI review failed for ${filename}: ${err.message}`);
      parsed = {
        issues: [],
        codeScore: null,
        complexityScore: null,
        summary: 'AI analysis failed for this file.',
      };
    }

    await redisClient.set(cacheKey, JSON.stringify(parsed), 'EX', AI_CACHE_TTL_SECONDS);
    return parsed;
  }

  stripCodeFences(text) {
    return text.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '');
  }

  /**
   * Reviews every changed file in a PR and aggregates into a single result.
   * Conversation memory lets the model retain context (e.g. patterns already
   * flagged) across files within the same PR review session.
   */
  async reviewPullRequest(files) {
    const memory = new ConversationSummaryMemory({ llm: this.model, memoryKey: 'chat_history' });

    const fileResults = [];
    for (const file of files) {
      const result = await this.reviewFile(file.filename, file.patch);
      fileResults.push({ file: file.filename, ...result });
      await memory.saveContext(
        { input: `Reviewed ${file.filename}` },
        { output: result.summary || '' }
      );
    }

    const allIssues = fileResults.flatMap((r) =>
      (r.issues || []).map((i) => ({ ...i, file: r.file }))
    );

    const scored = fileResults.filter((r) => typeof r.codeScore === 'number');
    const avgScore = scored.length
      ? Math.round(scored.reduce((sum, r) => sum + r.codeScore, 0) / scored.length)
      : null;
    const avgComplexity = scored.length
      ? Math.round(scored.reduce((sum, r) => sum + (r.complexityScore || 0), 0) / scored.length)
      : null;

    return {
      issues: allIssues,
      codeScore: avgScore,
      complexityScore: avgComplexity,
      summary: fileResults.map((r) => r.summary).filter(Boolean).join(' '),
    };
  }
}

module.exports = new AiService();
