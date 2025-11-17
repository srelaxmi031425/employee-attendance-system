const Joi = require('joi');

// Validation schemas
const schemas = {
  register: Joi.object({
    name: Joi.string().min(2).max(50).required().messages({
      'string.empty': 'Name is required',
      'string.min': 'Name must be at least 2 characters',
      'string.max': 'Name cannot exceed 50 characters'
    }),
    email: Joi.string().email().required().messages({
      'string.email': 'Please provide a valid email address',
      'string.empty': 'Email is required'
    }),
    password: Joi.string().min(6).required().messages({
      'string.empty': 'Password is required',
      'string.min': 'Password must be at least 6 characters'
    }),
    phone: Joi.string().pattern(/^[0-9+\-\s()]+$/).optional().messages({
      'string.pattern.base': 'Please provide a valid phone number'
    }),
    role: Joi.string().valid('employee', 'admin').default('employee').messages({
      'any.only': 'Role must be either employee or admin'
    }),
    workStartTime: Joi.string().pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).default('09:00').messages({
      'string.pattern.base': 'Work start time must be in HH:MM format'
    }),
    workEndTime: Joi.string().pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).default('18:00').messages({
      'string.pattern.base': 'Work end time must be in HH:MM format'
    })
  }),

  login: Joi.object({
    email: Joi.string().email().required().messages({
      'string.email': 'Please provide a valid email address',
      'string.empty': 'Email is required'
    }),
    password: Joi.string().required().messages({
      'string.empty': 'Password is required'
    })
  }),

  attendance: Joi.object({
    location: Joi.string().min(1).max(100).optional().messages({
      'string.empty': 'Location cannot be empty if provided',
      'string.max': 'Location cannot exceed 100 characters'
    }),
    notes: Joi.string().max(500).optional().messages({
      'string.max': 'Notes cannot exceed 500 characters'
    })
  }),

  task: Joi.object({
    title: Joi.string().min(1).max(200).required().messages({
      'string.empty': 'Task title is required',
      'string.max': 'Task title cannot exceed 200 characters'
    }),
    description: Joi.string().max(1000).optional().messages({
      'string.max': 'Task description cannot exceed 1000 characters'
    }),
    notes: Joi.string().max(1000).optional().messages({
      'string.max': 'Task notes cannot exceed 1000 characters'
    }),
    priority: Joi.string().valid('low', 'medium', 'high').default('medium').messages({
      'any.only': 'Priority must be low, medium, or high'
    }),
    estimatedHours: Joi.number().min(0).max(100).default(0).messages({
      'number.min': 'Estimated hours cannot be negative',
      'number.max': 'Estimated hours cannot exceed 100'
    }),
    dueDate: Joi.date().optional().messages({
      'date.base': 'Due date must be a valid date'
    })
  }),

  taskAssign: Joi.object({
    employeeId: Joi.string().required().messages({
      'string.empty': 'Employee ID is required'
    }),
    title: Joi.string().min(1).max(200).required().messages({
      'string.empty': 'Task title is required',
      'string.max': 'Task title cannot exceed 200 characters'
    }),
    description: Joi.string().max(1000).optional().messages({
      'string.max': 'Task description cannot exceed 1000 characters'
    }),
    notes: Joi.string().max(1000).optional().messages({
      'string.max': 'Task notes cannot exceed 1000 characters'
    }),
    priority: Joi.string().valid('low', 'medium', 'high').default('medium').messages({
      'any.only': 'Priority must be low, medium, or high'
    }),
    estimatedHours: Joi.number().min(0).max(100).default(0).messages({
      'number.min': 'Estimated hours cannot be negative',
      'number.max': 'Estimated hours cannot exceed 100'
    }),
    dueDate: Joi.date().optional().messages({
      'date.base': 'Due date must be a valid date'
    })
  }),

  taskStatus: Joi.object({
    status: Joi.string().valid('pending', 'in-progress', 'completed', 'cancelled').required().messages({
      'any.only': 'Status must be pending, in-progress, completed, or cancelled',
      'string.empty': 'Status is required'
    })
  }),

  attendanceQuery: Joi.object({
    page: Joi.number().integer().min(1).default(1).messages({
      'number.integer': 'Page must be an integer',
      'number.min': 'Page must be at least 1'
    }),
    limit: Joi.number().integer().min(1).max(100).default(10).messages({
      'number.integer': 'Limit must be an integer',
      'number.min': 'Limit must be at least 1',
      'number.max': 'Limit cannot exceed 100'
    }),
    startDate: Joi.date().optional().messages({
      'date.base': 'Start date must be a valid date'
    }),
    endDate: Joi.date().optional().messages({
      'date.base': 'End date must be a valid date'
    })
  })
};

// Add schema aliases for backward compatibility
schemas.createTask = schemas.task;
schemas.assignTask = schemas.taskAssign;
schemas.updateTaskStatus = schemas.taskStatus;

// Validation middleware factory
const validate = (schema) => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true
    });

    if (error) {
      const errorMessage = error.details
        .map(detail => detail.message)
        .join(', ');
      
      return res.status(400).json({
        status: 'error',
        message: 'Validation failed',
        errors: error.details.map(detail => ({
          field: detail.path.join('.'),
          message: detail.message
        }))
      });
    }

    req.body = value;
    next();
  };
};

// Query validation middleware
const validateQuery = (schema) => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.query, {
      abortEarly: false,
      stripUnknown: true
    });

    if (error) {
      const errorMessage = error.details
        .map(detail => detail.message)
        .join(', ');
      
      return res.status(400).json({
        status: 'error',
        message: 'Query validation failed',
        errors: error.details.map(detail => ({
          field: detail.path.join('.'),
          message: detail.message
        }))
      });
    }

    req.query = value;
    next();
  };
};

module.exports = {
  schemas,
  validate,
  validateQuery
};
