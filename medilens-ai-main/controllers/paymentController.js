const crypto = require("crypto");
const getRazorpay = require("../config/razorpay");
const { updateUserById } = require("../data/userStore");

const PLAN_AMOUNT = 29900; // ₹299 in paise
const PLAN_CURRENCY = "INR";

// POST /create-order
const createOrder = async (req, res) => {
  try {
    const razorpay = getRazorpay();

    const options = {
      amount: PLAN_AMOUNT,
      currency: PLAN_CURRENCY,
      receipt: `receipt_${req.user.id}_${Date.now()}`,
      notes: {
        userId: req.user.id,
        email: req.user.email,
      },
    };

    const order = await razorpay.orders.create(options);

    res.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
      userName: req.user.name,
      userEmail: req.user.email,
    });
  } catch (error) {
    console.error("Create order error:", error.message);
    res.status(500).json({ message: "Failed to create payment order.", error: error.message });
  }
};

// POST /verify-payment
const verifyPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ message: "Missing payment verification fields." });
    }

    // HMAC SHA256 verification
    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    if (expectedSignature !== razorpay_signature) {
      return res.status(400).json({ message: "Payment verification failed. Invalid signature." });
    }

    // Activate 30-day subscription
    const expiry = new Date();
    expiry.setDate(expiry.getDate() + 30);
    const expiryIso = expiry.toISOString();

    await updateUserById(req.user.id, {
      isSubscribed: true,
      subscriptionExpiry: expiryIso,
    });

    res.json({
      message: "Payment verified. Subscription activated!",
      subscriptionExpiry: expiryIso,
    });
  } catch (error) {
    console.error("Verify payment error:", error.message);
    res.status(500).json({ message: "Payment verification failed.", error: error.message });
  }
};

module.exports = { createOrder, verifyPayment };
