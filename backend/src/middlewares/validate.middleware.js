const ApiError = require('../utils/ApiError');

/**
 * Usage: router.post('/register', validate(authValidator.register), controller.register)
 * schema shape: { body?: Joi.object, params?: Joi.object, query?: Joi.object }
 */
const validate = (schema) => (req, res, next) => {
  const toValidate = ['body', 'params', 'query'].filter((key) => schema[key]);
  const errors = [];

  toValidate.forEach((key) => {
    const { error, value } = schema[key].validate(req[key], { abortEarly: false, stripUnknown: true });
    if (error) {
      errors.push(...error.details.map((d) => d.message.replace(/"/g, '')));
    } else {
      req[key] = value;
    }
  });

  if (errors.length) return next(ApiError.badRequest('Validation failed', errors));
  next();
};

module.exports = validate;
