import mongoose, { Schema } from "mongoose";
const applicationHistorySchema = new Schema({
    application: { type: Schema.Types.ObjectId, ref: "Application", required: true, index: true },
    status: {
        type: String,
        enum: ["pending", "under_review", "needs_documents", "approved", "rejected"],
        required: true,
    },
    note: { type: String, trim: true, maxlength: 1000 },
    changedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
}, { timestamps: { createdAt: true, updatedAt: false } });
export default mongoose.model("ApplicationHistory", applicationHistorySchema);
