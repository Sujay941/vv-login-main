import { sendError } from "../shared/errors";
import { verifyToken } from "../services/token";
export function requireAuth(request, response, next) {
    const authorization = request.header("authorization") ?? "";
    const match = /^Bearer ([^\s]+)$/.exec(authorization);
    const claims = match ? verifyToken(match[1]) : undefined;
    if (!claims) {
        sendError(response, 401, "UNAUTHORIZED", "A valid bearer token is required.");
        return;
    }
    request.auth = { userId: claims.sub, role: claims.role };
    next();
}
export function requireRole(role) {
    return (request, response, next) => {
        const auth = request.auth;
        if (!auth || auth.role !== role) {
            sendError(response, 403, "FORBIDDEN", "You are not authorized to perform this action.");
            return;
        }
        next();
    };
}
