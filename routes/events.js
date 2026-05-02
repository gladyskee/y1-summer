const express = require('express');
const router = express.Router();

const eventController = require('../controller/eventController');
const bookmarkController = require('../controller/bookmarksController');

router.get('/', eventController.getAllEvents);

router.get('/create', (req, res) => {
    const userId = req.session.user.id;
    res.render('create-event', { user: userId });
});

router.post('/create', eventController.createEvent);
router.post('/edit', eventController.editEvent);
router.post('/delete', eventController.deleteEvent);
router.post('/rsvp', eventController.rsvpToEvent);
router.post('/cancel-rsvp', eventController.cancelRSVP);
router.get('/my-events', eventController.getMyEvents);
router.get('/details', eventController.getEventDetails);

router.get('/edit/:id', eventController.getEditEvent);

router.post('/notifications/clear', eventController.clearNotifications);


module.exports = router;