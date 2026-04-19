const express = require('express');
const router = express.Router();
const videoController = require('../controllers/videoController');

router.post('/video-token', videoController.getToken);

module.exports = router;
