const Event = require('../models/Event');
const Bookmark = require('../models/bookmark');

exports.getWaitlistedEvents = async (req, res) => {
    try {
        const userId = req.user?.id || req.session?.user?.id;

        if (!userId) {
            return res.redirect('/login');
        }

        const allEvents = await Event.find().sort({ date: 1 });
        const waitlistedEvents = [];

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        for (let i = 0; i < allEvents.length; i++) {
            const event = allEvents[i];

            if (!event.waitlist) event.waitlist = [];
            if (!event.attendees) event.attendees = [];

            let eventDate = new Date(event.date);
            eventDate.setHours(0, 0, 0, 0);

            let isWaitlisted = false;
            for (let j = 0; j < event.waitlist.length; j++) {
                if (event.waitlist[j].toString() === userId) {
                    isWaitlisted = true;
                    break;
                }
            }

            let isAttending = false;
            for (let j = 0; j < event.attendees.length; j++) {
                if (event.attendees[j].toString() === userId) {
                    isAttending = true;
                    break;
                }
            }

            if (eventDate >= today && isWaitlisted && !isAttending) {
                waitlistedEvents.push(event);
            }
        }

        res.render('waitlist', {
            events: waitlistedEvents
        });
    } catch (err) {
        console.error(err);
        res.status(500).send("Error fetching waitlisted events.");
    }
};

exports.joinWaitlist = async (req, res) => {
    try {
        const { eventId } = req.body;
        const userId = req.user?.id || req.session?.user?.id;

        if (!userId) {
            return res.redirect('/login');
        }

        const event = await Event.findById(eventId);

        if (!event) {
            return res.status(404).send("Event not found.");
        }

        if (!event.waitlist) event.waitlist = [];
        if (!event.attendees) event.attendees = [];

        const today = new Date();
        if (event.rsvpDeadline) {
            const deadline = new Date(event.rsvpDeadline);
            if (today > deadline) {
                return res.redirect('/events?error=deadline_passed');
            }
        }

        if (event.organizer.toString() === userId) {
            return res.redirect('/events?error=is_organizer');
        }

        let isAttending = false;
        for (let i = 0; i < event.attendees.length; i++) {
            if (event.attendees[i].toString() === userId) {
                isAttending = true;
                break;
            }
        }

        let isWaitlisted = false;
        for (let i = 0; i < event.waitlist.length; i++) {
            if (event.waitlist[i].toString() === userId) {
                isWaitlisted = true;
                break;
            }
        }

        if (isAttending || isWaitlisted) {
            return res.redirect('/events?error=already_registered');
        }

        event.waitlist.push(userId);
        
        user.notifications.push({
        message: `You are waitlisted for ${event.title}`
        });

        await event.save();

        return res.redirect('/waitlist');
    } catch (err) {
        console.error(err);
        res.status(500).send("Error joining waitlist: " + err.message);
    }
};

exports.leaveWaitlist = async (req, res) => {
    try {
        const { eventId } = req.body;
        const userId = req.user?.id || req.session?.user?.id;

        if (!userId) {
            return res.redirect('/login');
        }

        const event = await Event.findById(eventId);

        if (!event) {
            return res.status(404).send("Event not found.");
        }

        if (!event.waitlist) {
            event.waitlist = [];
        }

        event.waitlist = event.waitlist.filter(id => id.toString() !== userId);
        await event.save();

        return res.redirect('/waitlist');
    } catch (err) {
        console.error(err);
        res.status(500).send("Error leaving waitlist: " + err.message);
    }
};