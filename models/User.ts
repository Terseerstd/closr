import { Schema, Document, Model, model, models } from "mongoose";

export interface IUser extends Document {
  name: string;
  email: string;
  password?: string;
  isVerified: boolean;
  verificationCode?: string;
  verificationCodeExpires?: Date;
  verificationAttempts?: number;
  passwordResetTokenHash?: string;
  passwordResetExpires?: Date;
  handle?: string; // public URL handle for /apply/[handle]
  businessName?: string;
  calendarUrl?: string; // booking link offered to high-priority leads
  autoFollowUps?: boolean; // send AI follow-ups on unanswered proposals
  subscription?: {
    plan?: "free" | "startup" | "professional" | "agency";
    status?: "active" | "non-renewing" | "attention" | "cancelled" | "completed";
    paystackCustomerCode?: string;
    paystackCustomerId?: number;
    subscriptionCode?: string;
    emailToken?: string;
    nextPaymentDate?: Date;
  };
  createdAt: Date;
}

const UserSchema = new Schema<IUser>({
  name: {
    type: String,
    required: [true, "Name is required"],
  },
  email: {
    type: String,
    required: [true, "Email is required"],
    unique: true,
    lowercase: true,
    trim: true,
  },
  password: {
    type: String,
    required: [true, "Password is required"],
  },
  isVerified: {
    type: Boolean,
    default: false,
  },
  verificationCode: {
    type: String,
  },
  verificationCodeExpires: {
    type: Date,
  },
  verificationAttempts: {
    type: Number,
    default: 0,
  },
  passwordResetTokenHash: {
    type: String,
  },
  passwordResetExpires: {
    type: Date,
  },
  handle: {
    type: String,
    unique: true,
    sparse: true,
    lowercase: true,
    trim: true,
  },
  businessName: {
    type: String,
    trim: true,
  },
  calendarUrl: {
    type: String,
    trim: true,
  },
  autoFollowUps: {
    type: Boolean,
    default: false,
  },
  subscription: {
    plan: { type: String, enum: ["free", "startup", "professional", "agency"], default: "free" },
    status: { type: String, enum: ["active", "non-renewing", "attention", "cancelled", "completed"] },
    paystackCustomerCode: { type: String, index: true, sparse: true },
    paystackCustomerId: { type: Number },
    subscriptionCode: { type: String, index: true, sparse: true },
    emailToken: { type: String },
    nextPaymentDate: { type: Date },
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const User = (models.User as Model<IUser>) || model<IUser>("User", UserSchema);
export default User;
