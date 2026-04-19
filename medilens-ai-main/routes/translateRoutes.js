const express = require("express");
const { translateController } = require("../controllers/translateController");

const router = express.Router();

router.post("/translate", translateController);

console.log("Translate route loaded");
module.exports = router;
