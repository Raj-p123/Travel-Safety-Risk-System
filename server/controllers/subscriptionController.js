const subscriptionService = require('../services/subscriptionService');
const asyncHandler = require('../utils/asyncHandler');

const getSubscriptions = asyncHandler(async (req, res) => {
  const result = await subscriptionService.getUserSubscriptions(req.user.id);

  res.status(200).json({
    success: true,
    data: result
  });
});

const createSubscription = asyncHandler(async (req, res) => {
  const result = await subscriptionService.createOrUpdateSubscription(
    req.user.id,
    req.body
  );

  res.status(result.isNew ? 201 : 200).json({
    success: true,
    data: result.subscription,
    message: result.message
  });
});

const updateSubscription = asyncHandler(async (req, res) => {
  const result = await subscriptionService.updateSubscription(
    req.user.id,
    req.params.id,
    req.body
  );

  res.status(200).json({
    success: true,
    data: result.subscription,
    message: result.message
  });
});

const deleteSubscription = asyncHandler(async (req, res) => {
  const result = await subscriptionService.deleteSubscription(
    req.user.id,
    req.params.id
  );

  res.status(200).json({
    success: true,
    message: result.message
  });
});

const checkSubscription = asyncHandler(async (req, res) => {
  const { city, country } = req.query;
  const result = await subscriptionService.checkDestinationSubscription(
    req.user.id,
    city,
    country
  );

  res.status(200).json({
    success: true,
    data: result
  });
});

module.exports = {
  checkSubscription,
  createSubscription,
  deleteSubscription,
  getSubscriptions,
  updateSubscription
};
