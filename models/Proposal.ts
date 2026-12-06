import mongoose, { Schema, Document } from "mongoose";

export interface IPricingTier {
  name: string;
  price: number;
  billingType: "one-time" | "monthly" | "milestone";
  description: string;
  features: string[];
  recommended?: boolean;
}

export interface IProposal extends Document {
  userId: mongoose.Types.ObjectId;
  offerId?: mongoose.Types.ObjectId;
  leadId?: mongoose.Types.ObjectId;
  publicSlug: string;
  title: string;
  clientName: string;
  clientEmail: string;
  clientCompany: string;
  status: "draft" | "sent" | "viewed" | "signed" | "paid";
  
  // Content Blocks
  problemStatement: string;
  proposedSolution: string;
  deliverables: string[];
  pricingTiers: IPricingTier[];
  selectedTierName?: string;
  roiStatement: string;
  nextSteps: string;

  // Sign & Pay
  signature?: {
    signed: boolean;
    signedAt?: Date;
    signedByName?: string;
    signatureDataUrl?: string;
    ipAddress?: string;
    userAgent?: string;
    contentHash?: string; // SHA-256 of the terms at signing time
  };
  payment?: {
    paid: boolean;
    paidAt?: Date;
    amount?: number; // main currency unit, e.g. naira
    currency?: string;
    provider?: "paystack";
    reference?: string; // Paystack transaction reference
    transactionId?: string;
    channel?: string;
  };

  analytics: {
    opensCount: number;
    lastViewedAt?: Date;
  };

  // Automated follow-ups
  lastContactAt?: Date; // last time the client was emailed (send, resend or follow-up)
  followUps: { step: number; sentAt: Date; subject: string }[];
  followUpsStopped?: boolean;

  createdAt: Date;
  updatedAt: Date;
}

const PricingTierSchema = new Schema<IPricingTier>({
  name: { type: String, required: true },
  price: { type: Number, required: true },
  billingType: {
    type: String,
    enum: ["one-time", "monthly", "milestone"],
    default: "one-time",
  },
  description: { type: String },
  features: [{ type: String }],
  recommended: { type: Boolean, default: false },
});

const ProposalSchema = new Schema<IProposal>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    offerId: { type: Schema.Types.ObjectId, ref: "Offer" },
    leadId: { type: Schema.Types.ObjectId, ref: "Lead", index: true, sparse: true },
    publicSlug: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    clientName: { type: String, required: true },
    clientEmail: { type: String, required: true },
    clientCompany: { type: String },
    status: {
      type: String,
      enum: ["draft", "sent", "viewed", "signed", "paid"],
      default: "draft",
    },
    problemStatement: { type: String, required: true },
    proposedSolution: { type: String, required: true },
    deliverables: [{ type: String }],
    pricingTiers: [PricingTierSchema],
    selectedTierName: { type: String },
    roiStatement: { type: String },
    nextSteps: { type: String },
    signature: {
      signed: { type: Boolean, default: false },
      signedAt: { type: Date },
      signedByName: { type: String },
      signatureDataUrl: { type: String },
      ipAddress: { type: String },
      userAgent: { type: String },
      contentHash: { type: String },
    },
    payment: {
      paid: { type: Boolean, default: false },
      paidAt: { type: Date },
      amount: { type: Number },
      currency: { type: String },
      provider: { type: String, enum: ["paystack"] },
      reference: { type: String, index: true, sparse: true },
      transactionId: { type: String },
      channel: { type: String },
    },
    analytics: {
      opensCount: { type: Number, default: 0 },
      lastViewedAt: { type: Date },
    },
    lastContactAt: { type: Date },
    followUps: [{ _id: false, step: Number, sentAt: Date, subject: String }],
    followUpsStopped: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default (mongoose.models.Proposal as mongoose.Model<IProposal>) ||
  mongoose.model<IProposal>("Proposal", ProposalSchema);
