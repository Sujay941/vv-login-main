export function sendError(response, status, code, message, details) {
    response.status(status).json({
        error: { code, message, ...(details === undefined ? {} : { details }) },
        message,
    });
}
