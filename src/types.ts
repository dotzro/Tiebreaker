export interface DecisionOption {
  id: string;
  name: string;
  description: string;
}

export interface EvaluationCriterion {
  id: string;
  name: string;
  weight: number; // e.g., 1 to 10 or 0 to 1
  description?: string;
}

export interface MatrixScore {
  optionId: string;
  criterionId: string;
  score: number; // 1 to 10
  rationale: string;
}

export interface RiskItem {
  name: string;
  probability: 'Low' | 'Medium' | 'High';
  severity: 'Low' | 'Medium' | 'High';
  mitigation: string;
}

export interface ScenarioGroup {
  optimistic: string;
  realistic: string;
  pessimistic: string;
}

export interface CognitiveBias {
  name: string;
  description: string;
  correction: string;
}

export interface DecisionAnalysisResults {
  summary: string;
  goalsAndSuccessCriteria: string;
  prosAndCons: Array<{
    optionId: string;
    optionName: string;
    pros: string[];
    cons: string[];
  }>;
  swotAnalysis?: Array<{
    optionId: string;
    optionName: string;
    strengths: string[];
    weaknesses: string[];
    opportunities: string[];
    threats: string[];
  }>;
  opportunityCosts: Array<{
    optionId: string;
    optionName: string;
    sacrificedValue: string;
    hiddenCosts: string;
  }>;
  riskAssessment: {
    majorRisks: RiskItem[];
    scenarios: Array<{
      optionId: string;
      optionName: string;
      bestCase: string;
      worstCase: string;
      mostLikely: string;
    }>;
  };
  scenarioPlanning: Array<{
    optionId: string;
    optionName: string;
    scenarios: ScenarioGroup;
  }>;
  cognitiveBiasReview: CognitiveBias[];
  devilAdvocateReview: {
    leadingOptionName: string;
    strongestArgumentsAgainst: string[];
  };
  confidenceAnalysis: {
    score: number; // 0 to 100
    supportingEvidence: string;
    missingInformation: string;
    keyAssumptions: string;
    sensitivityAnalysis: string; // which factors have largest impact
  };
  firstAndSecondOrderEffects?: Array<{
    optionId: string;
    optionName: string;
    firstOrder: string;
    secondOrder: string;
  }>;
  inversionThinking?: string;
  premortemAnalysis?: string;
  recommendation: {
    recommendedOptionName: string;
    rationale: string;
    majorTradeoffs: string;
    triggerConditionsForChange: string; // situations where recommendation changes
  };
  questionsToImproveConfidence: string[];
}

export interface UserPreferences {
  riskTolerance: 'Low' | 'Medium' | 'High';
  financialPriorities: string;
  careerAmbitions: string;
  lifestylePreferences: string;
  familyPriorities: string;
  timePreferences: string;
  personalValues: string[];
}

export interface DecisionSession {
  id: string;
  title: string;
  description: string;
  stakes: 'Low' | 'Medium' | 'High' | 'Life-Changing';
  deadline: string;
  budget: string;
  constraints: string;
  successCriteria: string;
  options: DecisionOption[];
  criteria: EvaluationCriterion[];
  scores: MatrixScore[]; // Flat list of scores
  analysisResults: DecisionAnalysisResults | null;
  preferences: UserPreferences;
  chatHistory: Array<{
    id: string;
    role: 'user' | 'model';
    message: string;
    timestamp: string;
  }>;
  updatedAt: string;
}
