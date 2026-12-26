/**
 * @fileoverview Content repurposing service using Google Gemini AI.
 * Transforms long-form content into platform-optimized social media posts.
 * @module lib/openai
 */

import { GoogleGenerativeAI } from '@google/generative-ai'
import { parseModelJson, isEmptyOutput } from './parse-model-json'

/** Supported social media platforms for content repurposing */
export type Platform = 'twitter' | 'linkedin' | 'instagram' | 'facebook' | 'threads' | 'tiktok' | 'summary'

/** Prompt instruction for each supported tone; the API validates against these keys. */
export const TONE_INSTRUCTIONS = {
  professional: 'Use a professional, authoritative tone.',
  casual: 'Use a casual, conversational tone.',
  witty: 'Use a witty, clever tone with subtle humor.',
  enthusiastic: 'Use an enthusiastic, energetic tone.',
  informative: 'Use a clear, informative, educational tone.',
  humorous: 'Use a light-hearted, humorous tone.',
} as const

/** Supported content tone options */
export type ToneOption = keyof typeof TONE_INSTRUCTIONS

/** Input parameters for content repurposing */
export interface RepurposeInput {
  /** Original long-form content to repurpose */
  content: string
  /** Target platforms for repurposed content */
  platforms: Platform[]
  /** Desired tone for the output content */
  tone: ToneOption
}

/** Output from content repurposing containing platform-specific content */
export interface RepurposeOutput {
  /** Array of tweets for a Twitter thread */
  twitter_thread: string[]
  /** LinkedIn post content */
  linkedin: string
  /** Instagram caption with hashtags */
  instagram: string
  /** Facebook post; only populated when the facebook platform is requested */
  facebook?: string
  /** Brief 2-3 sentence summary */
  summary: string
  /** Memorable quotes extracted from the content */
  quotes: string[]
}

// Google retires model versions (gemini-1.5-flash is no longer offered), so the id
// can be overridden with GEMINI_MODEL without a code change.
const DEFAULT_MODEL = 'gemini-3.5-flash-lite'

const SYSTEM_PROMPT = `You are an expert content repurposing assistant. Your job is to take long-form content (blog posts, articles) and transform them into platform-optimized social media content.

Guidelines:
- Twitter threads should be 5-10 tweets, each under 280 characters
- Start Twitter threads with a hook, end with a call to action
- LinkedIn posts should be professional but engaging, with line breaks for readability
- Instagram captions should be engaging with relevant hashtags (5-10 hashtags)
- Summaries should be 2-3 sentences capturing the key insight
- Extract 2-3 memorable quotes from the original content

Always maintain the core message and value of the original content.`

/**
 * Repurposes long-form content into platform-optimized social media posts.
 * @param input - The content and configuration for repurposing
 * @returns Platform-specific content including tweets, LinkedIn post, Instagram caption, and quotes
 * @throws {Error} When AI generation or JSON parsing fails
 */
export async function repurposeContent(input: RepurposeInput): Promise<RepurposeOutput> {
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '')
  const model = genAI.getGenerativeModel({ model: process.env.GEMINI_MODEL || DEFAULT_MODEL })

  const { content, platforms, tone } = input

  // Duplicate platforms would repeat the same instruction in the prompt.
  const requested = new Set(platforms)
  const platformInstructions = Array.from(requested).map(p => {
    switch (p) {
      case 'twitter':
        return 'Create a Twitter thread (5-10 tweets, each under 280 chars)'
      case 'linkedin':
        return 'Create a LinkedIn post (professional, with line breaks)'
      case 'instagram':
        return 'Create an Instagram caption (engaging, with 5-10 hashtags)'
      case 'facebook':
        return 'Create a Facebook post (conversational, with a question to prompt comments)'
      case 'summary':
        return 'Create a 2-3 sentence summary'
      default:
        return ''
    }
  }).join('\n')

  // The template used to list every platform, so the model wrote (and the API
  // returned) posts nobody asked for, paying output tokens for them.
  const jsonTemplate = [
    requested.has('twitter') && '  "twitter_thread": ["tweet 1", "tweet 2", ...]',
    requested.has('linkedin') && '  "linkedin": "linkedin post content"',
    requested.has('instagram') && '  "instagram": "instagram caption with #hashtags"',
    requested.has('facebook') && '  "facebook": "facebook post content"',
    requested.has('summary') && '  "summary": "2-3 sentence summary"',
    '  "quotes": ["quote 1", "quote 2"]',
  ].filter(Boolean).join(',\n')

  const prompt = `${SYSTEM_PROMPT}

${TONE_INSTRUCTIONS[tone]}

Please repurpose the following content:

---
${content}
---

Create the following:
${platformInstructions}
Also extract 2-3 memorable quotes from the content.

Respond ONLY with valid JSON in this exact format (no markdown, no code blocks):
{
${jsonTemplate}
}`

  const result = await model.generateContent(prompt)
  const response = result.response
  const text = response.text()

  const parsed: any = parseModelJson(text)

  // Model output is untrusted: a string where an array belongs (or vice versa)
  // would reach API clients as the wrong type.
  const str = (v: unknown) => (typeof v === 'string' ? v : '')
  const strs = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : typeof v === 'string' && v ? [v] : [])

  // Unrequested platforms stay empty even if the model volunteers them.
  const output: RepurposeOutput = {
    twitter_thread: requested.has('twitter') ? strs(parsed.twitter_thread) : [],
    linkedin: requested.has('linkedin') ? str(parsed.linkedin) : '',
    instagram: requested.has('instagram') ? str(parsed.instagram) : '',
    ...(requested.has('facebook') && { facebook: str(parsed.facebook) }),
    summary: requested.has('summary') ? str(parsed.summary) : '',
    quotes: strs(parsed.quotes),
  }

  // Valid JSON with none of the expected keys would return 200 and burn quota;
  // throwing sends the route down its release_request path instead.
  if (isEmptyOutput({ ...output })) throw new Error('Model response contained no usable content')
  return output
}
