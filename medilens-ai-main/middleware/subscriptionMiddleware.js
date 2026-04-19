const FREE_UPLOAD_LIMIT = 10;

const subscriptionMiddleware = async (req, res, next) => {
  try {
    const user = req.user;

    // If subscription expired, revert to free plan
    if (user.isSubscribed && user.subscriptionExpiry && new Date() > new Date(user.subscriptionExpiry)) {
      user.isSubscribed = false;
      user.subscriptionExpiry = null;
      await user.save();
      console.log(`Subscription expired for user: ${user.email}`);
    }

    // Allow subscribed users through
    if (user.isSubscribed) {
      return next();
    }

    // Check free upload limit
    if (user.uploadsUsed >= FREE_UPLOAD_LIMIT) {
      return res.status(403).json({
        message: "Free upload limit reached. Please upgrade to continue.",
        uploadsUsed: user.uploadsUsed,
        limit: FREE_UPLOAD_LIMIT,
        upgradeRequired: true,
      });
    }

    next();
  } catch (error) {
    console.error("Subscription middleware error:", error.message);
    return res.status(500).json({ message: "Server error in subscription check." });
  }
};

module.exports = subscriptionMiddleware;
