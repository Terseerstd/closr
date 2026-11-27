import mongoose, { Schema, Document } from "mongoose";

export interface ILead extends Document {
  userId: mongoose.Types.ObjectId;
  name: string;
  email: string;
  company?: string;
  website?: string;
  budgetRange: string;
  timeline: string;
  projectDescription: string;
  
  // AI Lead Intelligence Analysis
  qualificationScore: number; // 0-100
  tier: "high_priority" | "nurture" | "disqualify";
  summary: string;
  budgetFitAnalysis: string;
  intentSignals: string[];
  recommendedOfferAngle: string;
  
  status: "new" | "contacted" | "call_scheduled" | "proposal_sent" | "archived";
  createdAt: Date;
  updatedAt: Date;
}

const LeadSchema = new Schema<ILead>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: true },
    email: { type: String, required: true },
    company: { type: String },
    website: { type: String },
    budgetRange: { type: String, required: true },
    timeline: { type: String, required: true },
    projectDescription: { type: String, required: true },

    qualificationScore: { type: Number, default: 50 },
    tier: {
      type: String,
      enum: ["high_priority", "nurture", "disqualify"],
      default: "nurture",
    },
    summary: { type: String },
    budgetFitAnalysis: { type: String },
    intentSignals: [{ type: String }],
    recommendedOfferAngle: { type: String },

    status: {
      type: String,
      enum: ["new", "contacted", "call_scheduled", "proposal_sent", "archived"],
      default: "new",
    },
  },
  { timestamps: true }
);

export default mongoose.models.Lead || mongoose.model<ILead>("Lead", LeadSchema);
