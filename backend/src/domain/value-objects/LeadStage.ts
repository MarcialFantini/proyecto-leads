export enum LeadStage {
  COLD = 'cold',
  SCORED = 'scored',
  VIEWED = 'viewed',
  ANALYZED = 'analyzed',
  CONTACTED = 'contacted',
  INTERESTED = 'interested',
  PROPOSAL = 'proposal',
  WON = 'won',
  LOST = 'lost',
}

export const STAGE_ORDER: LeadStage[] = [
  LeadStage.COLD,
  LeadStage.SCORED,
  LeadStage.VIEWED,
  LeadStage.ANALYZED,
  LeadStage.CONTACTED,
  LeadStage.INTERESTED,
  LeadStage.PROPOSAL,
  LeadStage.WON,
  LeadStage.LOST,
];

export const STAGE_LABELS: Record<LeadStage, string> = {
  [LeadStage.COLD]: 'Leads Fríos',
  [LeadStage.SCORED]: 'Scoring',
  [LeadStage.VIEWED]: 'Vistos',
  [LeadStage.ANALYZED]: 'Analizados',
  [LeadStage.CONTACTED]: 'Contactados',
  [LeadStage.INTERESTED]: 'Interesados',
  [LeadStage.PROPOSAL]: 'Propuesta',
  [LeadStage.WON]: 'Ganados',
  [LeadStage.LOST]: 'Perdidos',
};
