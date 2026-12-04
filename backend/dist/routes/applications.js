import { Router } from "express";
import mongoose from "mongoose";
import Application from "../models/Application";
import ApplicationHistory from "../models/ApplicationHistory";
import { requireAuth, requireRole } from "../middleware/auth";
import { sendError } from "../shared/errors";
const router = Router();
const statuses = [
    "pending", "under_review", "needs_documents", "approved", "rejected",
];
const isText = (value, maxLength) => typeof value === "string" && value.trim().length > 0 && value.trim().length <= maxLength;
router.use(requireAuth);
router.get("/", async (request, response, next) => {
    try {
        const auth = request.auth;
        const filter = auth.role === "reviewer" ? {} : { applicant: auth.userId };
        const applications = await Application.find(filter).sort({ createdAt: -1 }).lean();
        response.json({ applications });
    }
    catch (error) {
        next(error);
    }
});
router.post("/", async (request, response, next) => {
    try {
        const body = request.body;
        if (!isText(body.type, 120) ||
            !isText(body.studentId, 80) ||
            !isText(body.fullName, 120) ||
            !isText(body.universityEmail, 254) ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.universityEmail) ||
            !isText(body.department, 120)) {
            sendError(response, 422, "VALIDATION_ERROR", "Application details are invalid.", {
                required: ["type", "studentId", "fullName", "universityEmail", "department"],
            });
            return;
        }
        const auth = request.auth;
        if (auth.role !== "student") {
            sendError(response, 403, "FORBIDDEN", "Only students can submit applications.");
            return;
        }
        const application = await Application.create({
            applicant: auth.userId,
            type: body.type.trim(),
            studentId: body.studentId.trim(),
            fullName: body.fullName.trim(),
            universityEmail: body.universityEmail.toLowerCase().trim(),
            department: body.department.trim(),
        });
        const history = await ApplicationHistory.create({
            application: application._id,
            status: application.status,
            note: "Application submitted",
            changedBy: auth.userId,
        });
        response.status(201).json({ application, history });
    }
    catch (error) {
        next(error);
    }
});
router.get("/:id", async (request, response, next) => {
    try {
        if (!mongoose.isValidObjectId(request.params.id)) {
            sendError(response, 404, "NOT_FOUND", "Application not found.");
            return;
        }
        const auth = request.auth;
        const application = await Application.findById(request.params.id).lean();
        if (!application) {
            sendError(response, 404, "NOT_FOUND", "Application not found.");
            return;
        }
        if (auth.role !== "reviewer" && application.applicant.toString() !== auth.userId) {
            sendError(response, 403, "FORBIDDEN", "You cannot access this application.");
            return;
        }
        const history = await ApplicationHistory.find({ application: application._id })
            .sort({ createdAt: 1 })
            .lean();
        response.json({ application, history });
    }
    catch (error) {
        next(error);
    }
});
router.patch("/:id/status", requireRole("reviewer"), async (request, response, next) => {
    try {
        if (!mongoose.isValidObjectId(request.params.id)) {
            sendError(response, 404, "NOT_FOUND", "Application not found.");
            return;
        }
        const { status, note } = request.body;
        if (!status || !statuses.includes(status) || (note !== undefined && (typeof note !== "string" || note.length > 1000))) {
            sendError(response, 400, "VALIDATION_ERROR", "Provide a valid status and an optional note up to 1000 characters.");
            return;
        }
        const auth = request.auth;
        const application = await Application.findById(request.params.id);
        if (!application) {
            sendError(response, 404, "NOT_FOUND", "Application not found.");
            return;
        }
        if (application.status === status) {
            sendError(response, 409, "CONFLICT", "Application already has this status.");
            return;
        }
        application.status = status;
        application.reviewer = new mongoose.Types.ObjectId(auth.userId);
        await application.save();
        const history = await ApplicationHistory.create({
            application: application._id,
            status,
            note: typeof note === "string" ? note.trim() : undefined,
            changedBy: auth.userId,
        });
        response.json({ application, history });
    }
    catch (error) {
        next(error);
    }
});
export default router;
