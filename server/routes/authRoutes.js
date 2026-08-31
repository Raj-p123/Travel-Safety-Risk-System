const express = require('express');
const { body } = require('express-validator');

const authController = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateRequest');

const router = express.Router();

router.post(
  '/register',
  [
    body('name')
      .trim()
      .notEmpty()
      .withMessage('Name is required')
      .isLength({ min: 2, max: 80 })
      .withMessage('Name must be between 2 and 80 characters'),
    body('email')
      .trim()
      .isEmail()
      .withMessage('A valid email is required')
      .normalizeEmail(),
    body('password')
      .isLength({ min: 8 })
      .withMessage('Password must be at least 8 characters long')
      .matches(/[A-Z]/)
      .withMessage('Password must include at least one uppercase letter')
      .matches(/[a-z]/)
      .withMessage('Password must include at least one lowercase letter')
      .matches(/[0-9]/)
      .withMessage('Password must include at least one number')
  ],
  validateRequest,
  authController.register
);

router.post(
  '/login',
  [
    body('email')
      .trim()
      .isEmail()
      .withMessage('A valid email is required')
      .normalizeEmail(),
    body('password').notEmpty().withMessage('Password is required')
  ],
  validateRequest,
  authController.login
);

router.post('/logout', authController.logout);
router.get('/me', protect, authController.getCurrentUser);

router
  .route('/profile')
  .get(protect, authController.getCurrentUser)
  .put(
    protect,
    [
      body('name')
        .optional()
        .trim()
        .notEmpty()
        .withMessage('Name cannot be empty')
        .isLength({ min: 2, max: 80 })
        .withMessage('Name must be between 2 and 80 characters'),
      body('country').optional().trim(),
      body('phone').optional().trim(),
      body('dateOfBirth').optional().trim(),
      body('gender').optional().trim(),
      body('address').optional().trim(),
      body('bio')
        .optional()
        .trim()
        .isLength({ max: 500 })
        .withMessage('Bio cannot exceed 500 characters'),
      body('travelPreferences')
        .optional()
        .trim()
        .isLength({ max: 500 })
        .withMessage('Travel preferences cannot exceed 500 characters'),
      body('avatar').optional().trim()
    ],
    validateRequest,
    authController.updateProfile
  )
  .patch(
    protect,
    [
      body('name')
        .optional()
        .trim()
        .notEmpty()
        .withMessage('Name cannot be empty')
        .isLength({ min: 2, max: 80 })
        .withMessage('Name must be between 2 and 80 characters'),
      body('bio')
        .optional()
        .trim()
        .isLength({ max: 500 })
        .withMessage('Bio cannot exceed 500 characters'),
      body('travelPreferences')
        .optional()
        .trim()
        .isLength({ max: 500 })
        .withMessage('Travel preferences cannot exceed 500 characters')
    ],
    validateRequest,
    authController.updateProfile
  );

router
  .route('/settings')
  .put(protect, authController.updateSettings)
  .patch(protect, authController.updateSettings);

router
  .route('/change-password')
  .put(protect, authController.changePassword)
  .patch(protect, authController.changePassword);

module.exports = router;
