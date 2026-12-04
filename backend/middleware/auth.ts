import type { Request, Response, NextFunction } from "express";
import { sendError } from "../shared/errors";
import type { ApiResponse, UserRole } from "../shared/types";
import { verifyToken } from "../services/token";

export interface AuthenticatedRequest extends Request {
  auth: { userId: string; role: UserRole };
}

export function requireAuth(
  request: Request,
  response: Response<ApiResponse>,
  next: NextFunction
): void {
  const authorization = request.header("authorization") ?? "";
  const match = /^Bearer ([^\s]+)$/.exec(authorization);
  const claims = match ? verifyToken(match[1]) : undefined;
  if (!claims) {
    sendError(response, 401, "UNAUTHORIZED", "A valid bearer token is required.");
    return;
  }
  (request as AuthenticatedRequest).auth = { userId: claims.sub, role: claims.role };
  next();
}

export function requireRole(role: UserRole) {
  return (request: Request, response: Response<ApiResponse>, next: NextFunction): void => {
    const auth = (request as AuthenticatedRequest).auth;
    if (!auth || auth.role !== role) {
      sendError(response, 403, "FORBIDDEN", "You are not authorized to perform this action.");
      return;
    }
    next();
  };
}
