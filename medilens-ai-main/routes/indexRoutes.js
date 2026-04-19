const express = require("express");
const { getServerStatus } = require("../controllers/healthController");

const router = express.Router();

router.get("/", getServerStatus);

module.exports = router;
