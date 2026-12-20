const { BadRequestError } = require('../utils/errors');

function validate(schema, source = 'body') {
  return (req, _res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));
      return next(new BadRequestError(details[0]?.message || 'Validation failed', details));
    }
    req[source] = result.data;
    next();
  };
}

module.exports = { validate };
