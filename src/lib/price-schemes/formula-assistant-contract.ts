import { z } from 'zod';
import { parseFormula } from './formula';

export const formulaAssistantMessageLimit = 800;
export const formulaAssistantTurnLimit = 12;
export const formulaAssistantRequestLimit = 20_000;
const shortText = z.string().trim().min(1).max(600);

export const formulaAssistantReplySchema = z.discriminatedUnion('kind', [
  z.strictObject({
    kind: z.literal('question'),
    text: shortText,
    options: z.array(z.string().trim().min(1).max(100)).max(4),
  }),
  z.strictObject({
    kind: z.literal('proposal'),
    text: shortText,
    formula: z
      .string()
      .trim()
      .min(1)
      .max(1000)
      .refine((formula) => {
        try {
          parseFormula(formula);
          return true;
        } catch {
          return false;
        }
      }),
    rounding: z.enum(['CENT', 'YUAN_UP', 'TEN_UP']).nullable(),
  }),
  z.strictObject({ kind: z.literal('unsupported'), text: shortText }),
]);
export type FormulaAssistantReply = z.infer<typeof formulaAssistantReplySchema>;
export type FormulaProposal = Extract<FormulaAssistantReply, { kind: 'proposal' }>;

const userMessage = z.string().trim().min(1).max(formulaAssistantMessageLimit);
export const formulaAssistantInputSchema = z.strictObject({
  locale: z.enum(['zh', 'en']),
  history: z
    .array(z.strictObject({ message: userMessage, reply: formulaAssistantReplySchema }))
    .max(formulaAssistantTurnLimit - 1),
  message: userMessage,
});
export type FormulaAssistantInput = z.infer<typeof formulaAssistantInputSchema>;
