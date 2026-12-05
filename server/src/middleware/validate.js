import { ApiError } from '../utils/ApiError.js';

/**
 * Validates req.body against a zod schema and replaces it with the parsed
 * (trimmed / coerced) value. Responds 400 with per-field messages on failure.
 */
export const validate = (schema) => (req, _res, next) => {
  const result = schema.safeParse(req.body ?? {});
  if (!result.success) {
    const fields = {};
    for (const issue of result.error.issues) {
      const key = issue.path.join('.') || 'body';
      if (!fields[key]) fields[key] = issue.message;
    }
    throw ApiError.badRequest(Object.values(fields)[0] || 'Invalid input', fields);
  }
  req.body = result.data;
  next();
};
