import mongoose, { Schema, Document } from "mongoose";

export interface IObjectionResponse {
  approach: string;
  headline: string;
  script: string;
  psychologicalMechanism: string;
}

export interface IObjectionLog extends Document {
  userId: mongoose.Types.ObjectId;
  clientName?: string;
  dealContext?: string;
  objectionText: string;
  category: "price_budget" | "timing_urgency" | "trust_risk" | "competitor_scope" | "authority_decision";
  responses: IObjectionResponse[];
  selectedScript?: string;
  outcome: "pending" | "resolved_won" | "still_stalled" | "lost";
  notes?: string;
  followUpDraft?: string;
  followUpSentAt?: Date; // when the owner was emailed a follow-up draft
  createdAt: Date;
  updatedAt: Date;
}

const ObjectionResponseSchema = new Schema<IObjectionResponse>({
  approach: { type: String, required: true },
  headline: { type: String, required: true },
  script: { type: String, required: true },
  psychologicalMechanism: { type: String, required: true },
});

const ObjectionLogSchema = new Schema<IObjectionLog>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    clientName: { type: String },
    dealContext: { type: String },
    objectionText: { type: String, required: true },
    category: {
      type: String,
      enum: ["price_budget", "timing_urgency", "trust_risk", "competitor_scope", "authority_decision"],
      default: "price_budget",
    },
    responses: [ObjectionResponseSchema],
    selectedScript: { type: String },
    outcome: {
      type: String,
      enum: ["pending", "resolved_won", "still_stalled", "lost"],
      default: "pending",
    },
    notes: { type: String },
    followUpDraft: { type: String },
    followUpSentAt: { type: Date },
  },
  { timestamps: true }
);

export default (mongoose.models.ObjectionLog as mongoose.Model<IObjectionLog>) ||
  mongoose.model<IObjectionLog>("ObjectionLog", ObjectionLogSchema);
