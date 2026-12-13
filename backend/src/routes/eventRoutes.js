const { Router } = require('express');
const eventController = require('../controllers/eventController');
const bookingController = require('../controllers/bookingController');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = Router();

// Every event endpoint requires a logged-in user.
router.use(authenticate);

router.get('/', eventController.listUpcoming);
// Registered before '/:id' routes so "search" is never treated as an id.
router.get('/search', eventController.search);

router.post('/', requireAdmin, eventController.create);
router.put('/:id', requireAdmin, eventController.update);
router.delete('/:id', requireAdmin, eventController.remove);
router.post('/:id/add-seats', requireAdmin, eventController.addSeats);

// Any logged-in user (including admins) can book.
router.post('/:id/book', bookingController.book);

module.exports = router;
