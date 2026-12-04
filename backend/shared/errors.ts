import type { Response } from "express";
import type { ApiResponse, ErrorCode } from "./types";

export function sendError(
  response: Response<ApiResponse>,
  status: number,
  code: ErrorCode,
  message: string,
  details?: unknown
): void {
  response.status(status).json({
    error: { code, message, ...(details === undefined ? {} : { details }) },
    message,
  });
}
