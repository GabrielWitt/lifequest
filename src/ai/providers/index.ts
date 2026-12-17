import type { PlanningTools } from '../planner';
import type { PlanRequest } from '../../domain/planning';
import type { AIProvider, Context, Proposal } from '../core';

export class DeterministicProvider implements AIProvider {
  generateDailyPlan(tools: PlanningTools, input: PlanRequest) {
    return tools.generateDailyPlan(input);
  }
  async suggest({ urgent }: Context): Promise<Proposal> {
    return { action: 'suggestPriority', priority: urgent ? 'high' : 'normal' };
  }
}
export interface OnDeviceAIProvider extends AIProvider {
  available(): Promise<boolean>;
  unload(): Promise<void>;
}
export interface LocalServerProvider extends AIProvider {
  readonly localEndpoint: URL;
}
export interface CloudAIProvider extends AIProvider {
  readonly serviceId: string;
}
