import type { NextFunction, Request, Response } from 'express';
import type { ZodError, ZodType } from 'zod';
import { ValidationError, type ErrorDetail } from '../errors/AppError';

// Runs before the controller. Invalid input never reaches the service, so nothing is saved.
export function validateBody(schema: ZodType) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      throw new ValidationError(toErrorDetails(result.error));
    }
    // Replace the raw body with the parsed one: only known fields, with the schema's types.
    req.body = result.data;
    next();
  };
}

// One entry per invalid field: the first problem found for that field.
function toErrorDetails(error: ZodError): ErrorDetail[] {
  const messageByField = new Map<string, string>();
  for (const issue of error.issues) {
    const field = issue.path.join('.');
    if (!messageByField.has(field)) {
      messageByField.set(field, issue.message);
    }
  }
  return [...messageByField].map(([field, message]) => ({ field, message }));
}