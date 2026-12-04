import mongoose, { Schema } from "mongoose";
import type { ApplicationStatus } from "../shared/types";

export interface IApplicationHistory {
  application: mongoose.Types.ObjectId;
  status: ApplicationStatus;
  note?: string;
  changedBy: mongoose.Types.ObjectId;
  createdAt: Date;
}

const applicationHistorySchema = new Schema<IApplicationHistory>(
  {
    application: { type: Schema.Types.ObjectId, ref: "Application", required: true, index: true },
    status: {
      type: String,
      enum: ["pending", "under_review", "needs_documents", "approved", "rejected"],
      required: true,
    },
    note: { type: String, trim: true, maxlength: 1000 },
    changedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export default mongoose.model<IApplicationHistory>("ApplicationHistory", applicationHistorySchema);
