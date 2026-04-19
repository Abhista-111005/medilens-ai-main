const jwt = require("jsonwebtoken");
const {
  createUser,
  getUserByEmail,
  getUserById,
  comparePassword,
} = require("../data/userStore");

const generateToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: "7d" });
};

// POST /auth/register
const register = async (req, res) => {
  try {
    const { name, email, password, gender, dob, address, phone } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: "Name, email, and password are required." });
    }

    const existingUser = await getUserByEmail(email);
    if (existingUser) {
      return res.status(409).json({ message: "Email already registered. Please log in." });
    }

    const user = await createUser({ name, email, password, gender, dob, address, phone });
    const token = generateToken(user.id);

    res.status(201).json({
      message: "Account created successfully.",
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        uploadsUsed: user.uploadsUsed,
        isSubscribed: user.isSubscribed,
      },
    });
  } catch (error) {
    console.error("Register error:", error.message);
    res.status(500).json({ message: "Registration failed.", error: error.message });
  }
};

// POST /auth/login
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required." });
    }

    const user = await getUserByEmail(email);
    if (!user) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    const isMatch = await comparePassword(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    const token = generateToken(user.id);

    res.json({
      message: "Login successful.",
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        uploadsUsed: user.uploadsUsed,
        isSubscribed: user.isSubscribed,
        subscriptionExpiry: user.subscriptionExpiry,
      },
    });
  } catch (error) {
    console.error("Login error:", error.message);
    res.status(500).json({ message: "Login failed.", error: error.message });
  }
};

// GET /auth/me
const getMe = async (req, res) => {
  try {
    const user = await getUserById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }
    const FREE_LIMIT = 10;
    const remaining = user.isSubscribed
      ? "Unlimited"
      : Math.max(0, FREE_LIMIT - user.uploadsUsed);

    res.json({
      id: user.id,
      name: user.name,
      email: user.email,
      uploadsUsed: user.uploadsUsed,
      isSubscribed: user.isSubscribed,
      subscriptionExpiry: user.subscriptionExpiry,
      remainingUploads: remaining,
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to get user data." });
  }
};

module.exports = { register, login, getMe };
