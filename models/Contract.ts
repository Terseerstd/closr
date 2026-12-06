import mongoose, { Schema, Document, Model } from "mongoose";

export type ContractType = "sow" | "retainer" | "msa";

export interface IContractSection {
  heading: string;
  body: string;
}

export interface IContract extends Document {
  userId: mongoose.Types.ObjectId;
  proposalId: mongoose.Types.ObjectId;
  type: ContractType;
  publicSlug: string;
  title: string;
  providerName: string;
  clientName: string;
  clientEmail: string;
  clientCompany?: string;
  sections: IContractSection[];
  status: "draft" | "sent" | "signed";
  sentAt?: Date;
  providerSignature?: { signedByName: string; signedAt: Date };
  clientSignature?: {
    signed: boolean;
    signedAt?: Date;
    signedByName?: string;
    signatureDataUrl?: string;
    ipAddress?: string;
    userAgent?: string;
    contentHash?: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

const ContractSchema = new Schema<IContract>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    proposalId: { type: Schema.Types.ObjectId, ref: "Proposal", required: true, index: true },
    type: { type: String, enum: ["sow", "retainer", "msa"], required: true },
    publicSlug: { type: String, required: true, unique: true },
    title: { type: String, required: true, maxlength: 200 },
    providerName: { type: String, required: true },
    clientName: { type: String, required: true },
    clientEmail: { type: String, required: true },
    clientCompany: { type: String },
    sections: [
      {
        _id: false,
        heading: { type: String, required: true, maxlength: 200 },
        body: { type: String, required: true, maxlength: 20000 },
      },
    ],
    status: { type: String, enum: ["draft", "sent", "signed"], default: "draft" },
    sentAt: { type: Date },
    providerSignature: { signedByName: String, signedAt: Date },
    clientSignature: {
      signed: { type: Boolean, default: false },
      signedAt: Date,
      signedByName: String,
      signatureDataUrl: String,
      ipAddress: String,
      userAgent: String,
      contentHash: String,
    },
  },
  { timestamps: true }
);

export default (mongoose.models.Contract as Model<IContract>) || mongoose.model<IContract>("Contract", ContractSchema);
