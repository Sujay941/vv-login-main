import mongoose, { Schema } from "mongoose";
const applicationSchema = new Schema({
    applicant: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    type: { type: String, required: true, trim: true, maxlength: 120 },
    studentId: { type: String, required: true, trim: true, maxlength: 80 },
    fullName: { type: String, required: true, trim: true, maxlength: 120 },
    universityEmail: { type: String, required: true, trim: true, lowercase: true },
    department: { type: String, required: true, trim: true, maxlength: 120 },
    status: {
        type: String,
        enum: ["pending", "under_review", "needs_documents", "approved", "rejected"],
        default: "pending",
        required: true,
        index: true,
    },
    reviewer: { type: Schema.Types.ObjectId, ref: "User" },
}, { timestamps: true });
export default mongoose.model("Application", applicationSchema);
