const Joi = require('joi');

const password = Joi.string().min(8).max(128).required().messages({
  'string.min': 'Password must be at least 8 characters',
});

exports.register = {
  body: Joi.object({
    name: Joi.string().min(2).max(100).required(),
    email: Joi.string().email().required(),
    password,
  }),
};

exports.login = {
  body: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().required(),
  }),
};

exports.forgotPassword = {
  body: Joi.object({
    email: Joi.string().email().required(),
  }),
};

exports.resetPassword = {
  params: Joi.object({
    token: Joi.string().required(),
  }),
  body: Joi.object({
    password,
  }),
};

exports.verifyEmail = {
  params: Joi.object({
    token: Joi.string().required(),
  }),
};
