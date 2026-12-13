const { Router } = require('express');
const bookingController = require('../controllers/bookingController');
const { authenticate } = require('../middleware/auth');

const router = Router();

router.use(authenticate);

router.get('/me', bookingController.listMine);
router.post('/:id/cancel', bookingController.cancel);

module.exports = router;
