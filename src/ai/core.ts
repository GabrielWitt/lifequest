import { settings, planProposal } from '../domain/planning';
import { z } from 'zod';

export const proposal = z.strictObject({
  action: z.literal('suggestPriority'),
  priority: z.enum(['normal', 'high']),
});
export type Proposal = Readonly<z.infer<typeof proposal>>;
export interface Context {
  readonly urgent: boolean;
}
export interface AIProvider {
  suggest(context: Context): Promise<unknown>;
}

export async function review(
  provider: AIProvider,
  context: Context,
  approve: (change: Proposal) => Promise<boolean>,
) {
  const change = Object.freeze(proposal.parse(await provider.suggest(context)));
  return (await approve(change)) === true ? change : null;
}

export const scheduleProposal = z.strictObject({
  action: z.literal('proposeSchedule'),
  expectedRevision: z.number().int().nonnegative(),
  settings,
  reason: z.string().trim().min(1),
  requiresApproval: z.literal(true),
});
export const agentProposal = z.union([
  proposal,
  planProposal,
  scheduleProposal,
]);
export type AgentProposal = z.infer<typeof agentProposal>;
