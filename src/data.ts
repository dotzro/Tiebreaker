import { DecisionSession, UserPreferences } from "./types";

export const DEFAULT_PREFERENCES: UserPreferences = {
  riskTolerance: 'Medium',
  financialPriorities: 'Long-term stability and ROI optimization.',
  careerAmbitions: 'Accelerating into executive leadership, prioritizing high-impact technical exposure.',
  lifestylePreferences: 'Balanced work-life integration with high mental energy and vibrant local culture.',
  familyPriorities: 'Creating a secure, educational enviornment with quick transport links.',
  timePreferences: 'Deep focus work with short daily commutes.',
  personalValues: ['Happiness', 'Stability', 'Career growth', 'Learning', 'Freedom']
};

export const PRESET_DECISIONS: DecisionSession[] = [
  {
    id: "sf-vs-london",
    title: "Relocate from San Francisco to London for a Career Opportunity",
    description: "Whether to accept a Director of Product role at a scaling fintech unicorn in London, or remain in San Francisco in my current Senior Product Manager role at a stable FAANG company.",
    stakes: "High",
    deadline: "2026-07-15",
    budget: "$15,000 relocation allowance",
    constraints: "Requires visa sponsorship (provided by new company). 30-day notice period at FAANG.",
    successCriteria: "Achieve a role with larger scope, accelerate career progress, maintain equivalent purchasing power, and enjoy a rich cultural experience for my family.",
    options: [
      {
        id: "opt-1",
        name: "Remain in SF at FAANG Company",
        description: "Stay in current safe role. Safe, steady growth, high compensation in US Dollars, great weather."
      },
      {
        id: "opt-2",
        name: "Relocate to London for Unicorn Fintech",
        description: "Move to London. Rapidly scale fintech product scope, earn stock options, live in a major European hub."
      },
      {
        id: "opt-3",
        name: "Hybrid: Ask current FAANG for internal London transfer",
        description: "Remain with current employer but relocate internally. Safeguards compensation structure but may delay promotion."
      }
    ],
    criteria: [
      { id: "crit-1", name: "Career Acceleration & Title Progression", weight: 9 },
      { id: "crit-2", name: "Total Compensation & Financial Value", weight: 8 },
      { id: "crit-3", name: "Workplace Stability & Less Stress", weight: 6 },
      { id: "crit-4", name: "Cultural Quality of Life & Family Support", weight: 7 },
      { id: "crit-5", name: "Future Network and Pedigree", weight: 7 }
    ],
    scores: [
      { optionId: "opt-1", criterionId: "crit-1", score: 6, rationale: "Slow but predictable advancement trail." },
      { optionId: "opt-1", criterionId: "crit-2", score: 9, rationale: "Top-tier cash & liquid equity." },
      { optionId: "opt-1", criterionId: "crit-3", score: 8, rationale: "Consistent work hours with known expectations." },
      { optionId: "opt-1", criterionId: "crit-4", score: 7, rationale: "Established social circle." },
      { optionId: "opt-1", criterionId: "crit-5", score: 8, rationale: "Excellent FAANG brand equity on resume." },

      { optionId: "opt-2", criterionId: "crit-1", score: 9, rationale: "Director title with high expansion capability." },
      { optionId: "opt-2", criterionId: "crit-2", score: 7, rationale: "Lower cash ratio, high risk/reward equity." },
      { optionId: "opt-2", criterionId: "crit-3", score: 4, rationale: "High hours and market volatility in fintech." },
      { optionId: "opt-2", criterionId: "crit-4", score: 9, rationale: "Exceptional historical setting, quick European travels." },
      { optionId: "opt-2", criterionId: "crit-5", score: 9, rationale: "Direct executive exposure and diverse networking." },

      { optionId: "opt-3", criterionId: "crit-1", score: 6, rationale: "Promotions are notoriously slow in satellite branches." },
      { optionId: "opt-3", criterionId: "crit-2", score: 7, rationale: "Relocation comes with UK local adjustments." },
      { optionId: "opt-3", criterionId: "crit-3", score: 7, rationale: "Slightly less stability due to alignment shifts." },
      { optionId: "opt-3", criterionId: "crit-4", score: 8, rationale: "Great combination of safety in UK location." },
      { optionId: "opt-3", criterionId: "crit-5", score: 8, rationale: "Maintains international corporate standing." }
    ],
    preferences: {
      ...DEFAULT_PREFERENCES,
      riskTolerance: 'High',
      careerAmbitions: 'Accelerating into global product leadership with major scaling experience.'
    },
    chatHistory: [
      {
        id: "msg-1",
        role: "user",
        message: "Hi, I am trying to choose between keeping my stable PM position in San Francisco and moving to London for a Director role at a fintech unicorn. This feels like a major career pivot.",
        timestamp: "2026-06-15T12:00:00Z"
      },
      {
        id: "msg-2",
        role: "model",
        message: "This is a classical high-stakes career and lifestyle decision. The trade-off centers on steady predictability and top absolute compensation versus rapid status advancement and high-growth equity upside. Let me help you analyze using multiple frameworks. I notice a potential status-quo cognitive bias: we easily fear moving due to loss aversion, even if current career growth has flattened.",
        timestamp: "2026-06-15T12:01:00Z"
      }
    ],
    analysisResults: {
      summary: "This high-stakes career relocation decision represents a strategic pivot from low-volatility stability to high-beta, high-exposure scaling. The primary driver is balancing career acceleration against total liquid cash compensation.",
      goalsAndSuccessCriteria: "Accelerate title progress to Director level, build zero-to-one product leadership pedigree, and facilitate structural cultural learning for the family under a secure financial framework.",
      prosAndCons: [
        {
          optionId: "opt-1",
          optionName: "Remain in SF at FAANG Company",
          pros: ["Extremely high cash and liquid RSUs", "Established social network in California", "Highly stable work environment"],
          cons: ["Career plateaus; promotion timeline is highly bureaucratic", "Cost of living remains persistently elevated with high taxes"]
        },
        {
          optionId: "opt-2",
          optionName: "Relocate to London for Unicorn Fintech",
          pros: ["Significant title boost (PM to Director)", "Direct control of a large, high-growth strategy", "Exceptional European exposure and global worldview"],
          cons: ["Stock options are highly illiquid and volatile", "Higher tax brackets in the UK relative to the base cash compensation"]
        },
        {
          optionId: "opt-3",
          optionName: "Hybrid: Ask current FAANG for internal London transfer",
          pros: ["Corporate transfer safety", "Experience London culture", "Maintains FAANG pedigree"],
          cons: ["High delay in local promotion boards", "UK compensation scale down for internal transfers"]
        }
      ],
      swotAnalysis: [
        {
          optionId: "opt-1",
          optionName: "Remain in SF at FAANG Company",
          strengths: ["Liquid financial buffer", "World class brand"],
          weaknesses: ["Repetitive operational scopes", "Bureaucratic overhead"],
          opportunities: ["Wait for easier US-based unicorn roles"],
          threats: ["Comfort zone trap flatlines personal development"]
        },
        {
          optionId: "opt-2",
          optionName: "Relocate to London for Unicorn Fintech",
          strengths: ["Executive decision speed", "Direct leadership footprint"],
          weaknesses: ["Unproven unit economics of startup"],
          opportunities: ["Establish early foothold in booming UK Fintech market"],
          threats: ["Company fails to clear next funding round"]
        },
        {
          optionId: "opt-3",
          optionName: "Hybrid: Ask current FAANG for internal London transfer",
          strengths: ["Familiar tools", "Guaranteed relocation expenses paid"],
          weaknesses: ["Lower priority in overseas offices"],
          opportunities: ["Transition to EMEA business development projects"],
          threats: ["Vague timeline on internal slot approvals"]
        }
      ],
      opportunityCosts: [
        {
          optionId: "opt-1",
          optionName: "Remain in SF at FAANG Company",
          sacrificedValue: "Sacrifices critical executive learning years and international scaling networks.",
          hiddenCosts: "Long-term career friction of being labeled a mid-level manager indefinitely."
        },
        {
          optionId: "opt-2",
          optionName: "Relocate to London for Unicorn Fintech",
          sacrificedValue: "Sacrifices predictable wealth compounding via liquid public tech stocks.",
          hiddenCosts: "Significant psychic and adjustment costs of international administrative relocation."
        },
        {
          optionId: "opt-3",
          optionName: "Hybrid: Ask current FAANG for internal London transfer",
          sacrificedValue: "Sacrifices the leverage of the dual-offer window.",
          hiddenCosts: "Weeks of administrative reviews and back-and-forth internal negotiations."
        }
      ],
      riskAssessment: {
        majorRisks: [
          {
            name: "Fintech Cash Burn Rate",
            probability: "High",
            severity: "High",
            mitigation: "Negotiate a 6-month severance package upfront in the employment agreement."
          },
          {
            name: "Relocation Friction & Stress",
            probability: "Medium",
            severity: "Medium",
            mitigation: "Utilize professional moving consultants and negotiate full temporary housing for 60 days."
          }
        ],
        scenarios: [
          {
            optionId: "opt-1",
            optionName: "Remain in SF at FAANG Company",
            bestCase: "Receive a minor promotion within 12 months with stock refresher grants.",
            worstCase: "Layoffs hit the division and you are stuck searching in an over-saturated SF market.",
            mostLikely: "Incremental raises with steady, somewhat unexciting work scopes."
          },
          {
            optionId: "opt-2",
            optionName: "Relocate to London for Unicorn Fintech",
            bestCase: "Fintech scales, IPOs in 3 years, option package becomes life-changing wealth, title rises to VP.",
            worstCase: "Fintech shuts down in 9 months, visa is invalidated, and you must rapidly find local sponsorship.",
            mostLikely: "Intense scaling work, options remain opaque, but Director pedigree opens extensive EMEA roles."
          }
        ]
      },
      scenarioPlanning: [
        {
          optionId: "opt-2",
          optionName: "Relocate to London for Unicorn Fintech",
          scenarios: {
            optimistic: "UK fintech thrives with regulatory ease, stock options achieve valuation milestone of $2B.",
            realistic: "Company grows steadily. Demanding 60-hour weeks. Great leadership learning, comfortable flats.",
            pessimistic: "Fintech pivots, cuts key divisions, massive cultural restructuring occurs."
          }
        }
      ],
      cognitiveBiasReview: [
        {
          name: "Sunk Cost Fallacy",
          description: "Sticking to the SF role solely because you spent 4 years building equity and relationship credit there.",
          correction: "Imagine you are starting fresh today with zero tenure. Which option offers the highest future ROI?"
        },
        {
          name: "Loss Aversion",
          description: "Overvaluing the loss of short-term liquid cash compensation while undervaluing long-term equity growth.",
          correction: "Recognize that title progression is a durable compounding asset whereas direct compensation can always be re-leveraged later."
        }
      ],
      devilAdvocateReview: {
        leadingOptionName: "Relocate to London for Unicorn Fintech",
        strongestArgumentsAgainst: [
          "Director title in name only if startup cash burn leads to restructuring.",
          "High tax environment reduces base purchasing power for family items.",
          "Startup option equity is highly correlated with market interest rates."
        ]
      },
      confidenceAnalysis: {
        score: 85,
        supportingEvidence: "Clear written offers, verified fintech funding rounds, relocation packages explicitly detailed.",
        missingInformation: "Specific equity vesting calendar details and precise cost-of-living adjustments in London.",
        keyAssumptions: "Assuming the fintech startup maintains at least an 18-month cash runway under current macroeconomic regimes.",
        sensitivityAnalysis: "The recommendation hinges heavily on Careers Progression. If career acceleration weight drops, remaining at stable FAANG would dominate."
      },
      firstAndSecondOrderEffects: [
        {
          optionId: "opt-2",
          optionName: "Relocate to London for Unicorn Fintech",
          firstOrder: "accept Director title, move household across the Atlantic.",
          secondOrder: "Unintended: Establishing a powerful transatlantic corporate network, children gaining multicultural global schooling."
        }
      ],
      inversionThinking: "To make the relocation decision fail completely, several conditions would have to occur: accepting an illiquid package without negotiating secondary runway support, failure to vet the fintech's series funding, and failing to secure comfortable family accommodation early. Mitigate these modes directly.",
      premortemAnalysis: "Imagine we are 5 years in the future, and this Fintech relocation has been a disaster. The primary causes were: 1. The startup ran out of capital in a post-bubble tech winter. 2. London cost inflation severely squeezed disposable incomes. Mitigation: Secure a base cash portion guarantee or a sign-on bonus to safeguard emergency cash reserves in USD.",
      recommendation: {
        recommendedOptionName: "Relocate to London for Unicorn Fintech",
        rationale: "Given your stated high risk tolerance and primary value weights on Career Acceleration (9/10) and Learning (8/10), accepting the Director role yields the highest-quality long-term option value. The immediate title promotion and zero-to-one executive leadership experience will establish a permanent high-tier professional baseline that outweighs short-term public stock stability.",
        majorTradeoffs: "Sacrificing approximately 20% in immediately liquid compensation, and bearing the stress of international logistics.",
        triggerConditionsForChange: "If the fintech unicorn fails to close its next scheduled bridge round before acceptance, or if personal risk tolerance shifts to Low."
      },
      questionsToImproveConfidence: [
        "What is the startup's precise monthly net burn rate and confirmed cash-on-hand runway?",
        "Are there secondary option liquidity events scheduled (e.g., tender offers) in the coming 24 months?",
        "What is the exact office coordinate and relocation coverage limits for temporary London lodging?"
      ]
    },
    updatedAt: "2026-06-15T12:05:00Z"
  },
  {
    id: "hiring-designer-vs-marketing",
    title: "Hire a Lead Product Designer vs Launch Paid Marketing Campaign",
    description: "Our SaaS startup has $25,000 remaining in quarterly discretionary budget. Deciding whether to hire a contract Lead Product Designer for a UX overhaul of our core acquisition funnel, or deploy the budget into paid marketing channels.",
    stakes: "Medium",
    deadline: "2026-07-01",
    budget: "$25,000",
    constraints: "Must spend resources within this financial quarter to hit growth milestones.",
    successCriteria: "Achieve a minimum 20% increase in active trial sign-ups with positive long-term retention trends.",
    options: [
      {
        id: "m-opt-1",
        name: "Deploy Paid Ad Campaign",
        description: "Spend $25k on Google/Meta ads for direct-response traffic. Instant volume boost."
      },
      {
        id: "m-opt-2",
        name: "UX Refactoring Freelancer",
        description: "Retain top-tier UX designer to rebuild high friction registration funnels."
      }
    ],
    criteria: [
      { id: "m-crit-1", name: "Immediate Trial Sign-up Growth", weight: 8 },
      { id: "m-crit-2", name: "Long-term Value & Return on Investment", weight: 9 },
      { id: "m-crit-3", name: "Internal Capability Building", weight: 5 },
      { id: "m-crit-4", name: "Risk profile/Certainty", weight: 7 }
    ],
    scores: [
      { optionId: "m-opt-1", criterionId: "m-crit-1", score: 9, rationale: "Direct paid traffic buys instant clicks and sign-ups." },
      { optionId: "m-opt-1", criterionId: "m-crit-2", score: 4, rationale: "Once ad spend stops to zero, the user flow shuts down." },
      { optionId: "m-opt-1", criterionId: "m-crit-3", score: 2, rationale: "Does not build permanent assets or tools." },
      { optionId: "m-opt-1", criterionId: "m-crit-4", score: 7, rationale: "Ads have highly predictable unit economics." },

      { optionId: "m-opt-2", criterionId: "m-crit-1", score: 5, rationale: "UX refactor takes 45 days; benefits are heavily lagging." },
      { optionId: "m-opt-2", criterionId: "m-crit-2", score: 9, rationale: "Permanently improves systemic activation rates forever." },
      { optionId: "m-opt-2", criterionId: "m-crit-3", score: 8, rationale: "Provides style guides, components, design systems." },
      { optionId: "m-opt-2", criterionId: "m-crit-4", score: 5, rationale: "Conversion lift from redesign is hopeful but not guaranteed." }
    ],
    preferences: {
      ...DEFAULT_PREFERENCES,
      riskTolerance: 'Medium',
      financialPriorities: 'Capital-efficient growth and LTV:CAC optimization.'
    },
    chatHistory: [],
    analysisResults: null,
    updatedAt: "2026-06-15T10:00:00Z"
  }
];
