export type TriageStatus = "RED" | "YELLOW" | "GREEN";

export interface TriageResult {
  status: TriageStatus;
  labelEn: string;
  labelUr: string;
  labelSd: string;
  action: string;
}

export interface ChildRecord {
  id?: string;
  childName: string;
  ageMonths: number;
  weightKg: number;
  muacCm: number;
  district: "Tharparkar" | "Umerkot" | "Badin" | "Sanghar";
  village: string;
  status: TriageStatus;
  notes?: string;
  dietPlanEn?: string;
  dietPlanUrdu?: string;
  dietPlanSindhi?: string;
  createdAt: number;
  isPendingSync?: boolean;
}

export function calculateMuacTriage(muacCm: number): TriageResult {
  if (muacCm < 11.5) {
    return {
      status: "RED",
      labelEn: "Severe Acute Malnutrition (SAM)",
      labelUr: "شدید غذائی قلت (SAM)",
      labelSd: "سخت غذائي کوٽ (SAM)",
      action: "Urgent referral to OTP stabilization center + therapeutic feeding.",
    };
  }
  if (muacCm < 12.5) {
    return {
      status: "YELLOW",
      labelEn: "Moderate Acute Malnutrition (MAM)",
      labelUr: "درمیانی غذائی قلت (MAM)",
      labelSd: " وچولي غذائي کوٽ (MAM)",
      action: "Supplementary feeding + bi-weekly LHW follow-up.",
    };
  }
  return {
    status: "GREEN",
    labelEn: "Normal / Healthy Growth",
    labelUr: "صحت مند نشوونما",
    labelSd: "صحت مند واڌ ويجهه",
    action: "Continue home nutrition & routine monthly screening.",
  };
}