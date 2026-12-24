const express = require('express');
const router = express.Router();
const { getHomeData, verifyCertificate } = require('../controllers/publicController');

router.get('/home', getHomeData);
router.get('/certificates/verify/:certificateId', verifyCertificate);

module.exports = router;
