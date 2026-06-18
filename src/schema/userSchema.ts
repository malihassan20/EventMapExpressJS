import Joi from "joi";

export const createUserSchema = Joi.object({
    id: Joi.number()
        .integer()
        .positive()
        .required()
        .messages({
            "number.base": "id must be a number",
            "number.integer": "id must be an integer",
            "number.positive": "id must be positive",
            "any.required": "id is required",
        }),

    name: Joi.string()
        .min(3)
        .max(50)
        .required()
        .messages({
            "string.min": "name must be at least 3 characters",
            "any.required": "name is required",
        }),

    email: Joi.string()
        .email()
        .required()
        .messages({
            "string.email": "email must be valid",
            "any.required": "email is required",
        }),
});

export const userIdSchema = Joi.object({

    id: Joi.number()
        .integer()
        .positive()
        .required(),

});