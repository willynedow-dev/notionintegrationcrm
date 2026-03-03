import fs from 'node:fs/promises';
import OpenAI from 'openai';
import { ExtractionResult } from '../types/domain';

const extractionSchema = {
  name: 'crm_extraction',
  schema: {
    type: 'object',
    additionalProperties: false,
    properties: {
      person_candidates: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: false,
          properties: {
            name: { type: 'string' },
            confidence: { type: 'number' },
            reason: { type: 'string' }
          },
          required: ['name', 'confidence', 'reason']
        }
      },
      log_items: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: false,
          properties: {
            person_name: { type: 'string' },
            event_date: { type: ['string', 'null'] },
            category: { type: 'array', items: { type: 'string' } },
            details_short: { type: 'string' },
            confidence: { type: 'number' },
            needs_review: { type: 'boolean' }
          },
          required: ['person_name', 'event_date', 'category', 'details_short', 'confidence', 'needs_review']
        }
      },
      questions_for_user: { type: 'array', items: { type: 'string' } }
    },
    required: ['person_candidates', 'log_items', 'questions_for_user']
  },
  strict: true
};

export class OpenAiProcessor {
  private client: OpenAI;

  constructor(apiKey: string) {
    this.client = new OpenAI({ apiKey });
  }

  async transcribeAudio(filePath: string): Promise<string> {
    const transcription = await this.client.audio.transcriptions.create({
      file: await OpenAI.toFile(await fs.readFile(filePath), 'audio.ogg'),
      model: 'gpt-4o-mini-transcribe'
    });
    return transcription.text;
  }

  async extractFromTextAndImage(input: { text?: string; imagePath?: string; context?: string }): Promise<ExtractionResult> {
    const content: any[] = [];
    if (input.text) {
      content.push({ type: 'text', text: input.text });
    }
    if (input.context) {
      content.push({ type: 'text', text: `Notion-Kontext:\n${input.context}` });
    }
    if (input.imagePath) {
      const imageB64 = (await fs.readFile(input.imagePath)).toString('base64');
      content.push({ type: 'image_url', image_url: { url: `data:image/jpeg;base64,${imageB64}` } });
    }

    const completion = await this.client.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content:
            'Du bist ein deutscher CRM-Extraktionsassistent. Antwort nur als valides JSON nach Schema. Nutze kurze Details (1-2 Sätze).'
        },
        {
          role: 'user',
          content
        }
      ],
      response_format: {
        type: 'json_schema',
        json_schema: extractionSchema
      }
    });

    const raw = completion.choices[0]?.message?.content;
    if (!raw) {
      throw new Error('OpenAI extraction returned empty content');
    }

    return JSON.parse(raw) as ExtractionResult;
  }
}
