const Event = require('../models/Event');
const User = require('../models/User');
const Bookmark = require('../models/bookmark');

exports.getAllEvents = async (req, res) => {
    try {
        const { filter, searchDate, searchTitle, successMessage } = req.query;
        const userId = req.user.id;

        const currentUser = await User.findById(userId);
        if (!currentUser) return res.redirect('/login');

        let notifications = [];

        if (currentUser.notifications) {
            notifications = currentUser.notifications.slice(-5).reverse();
        }

        const allNotifications = currentUser.notifications;

        let query = {};
        if (searchDate) {
            query.date = searchDate;
        }

        let allEvents = await Event.find(query).sort({ date: 1 });

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        let upcomingEvents = [];

        for (let i = 0; i < allEvents.length; i++) {
            const event = allEvents[i];

            let eventDate = new Date(event.date);
            eventDate.setHours(0, 0, 0, 0);

            if (eventDate >= today) {
                upcomingEvents.push(event);
            }
        }


        const allUsers = await User.find(); 

        let filteredEvents = [];

        for (let i = 0; i < upcomingEvents.length; i++) {
            const event = upcomingEvents[i];
            let keepEvent = true;

            if (searchTitle) {
                const titleLower = event.title.toLowerCase(); 
                const searchLower = searchTitle.toLowerCase();
                if (titleLower.indexOf(searchLower) === -1) {
                    keepEvent = false;
                }
            }

            if (filter === 'mine') {
                let found = false;

                for (let j = 0; j < event.attendees.length; j++) {
                    if (event.attendees[j].toString() === userId) {
                        found = true;
                        break;
                    }
                }

                if (!found) {
                    keepEvent = false;
                }
            }

            if (keepEvent) {
                filteredEvents.push(event);
            }
        }

        const userMap = {};
        for (let j = 0; j < allUsers.length; j++) {
            const u = allUsers[j];
            userMap[u._id.toString()] = u.username;   // controller converts user ids to usernames
        }

        for (let k = 0; k < filteredEvents.length; k++) {
            const event = filteredEvents[k];

            if (!event.attendees) {
                event.attendees = [];
            }

            if (!event.waitlist) {
                event.waitlist = [];
            }
            event.organizerName = userMap[event.organizer.toString()] || "Unknown";

            let names = [];
            for (let m = 0; m < event.attendees.length; m++) {
                const attendeeId = event.attendees[m].toString();
                names.push(userMap[attendeeId] || "Unknown");
            }
            event.attendeeNames = names;

            let waitlistNames = [];                                     // lines 98-103: for each event, Map waitlist IDs to usernames
            for (let n = 0; n < event.waitlist.length; n++) {
                const waitlistId = event.waitlist[n].toString();
                waitlistNames.push(userMap[waitlistId] || "Unknown");
            }
            event.waitlistNames = waitlistNames;

            let isAttending = false;
            for (let i = 0; i < event.attendees.length; i++) {
                if (event.attendees[i].toString() === userId) {
                    isAttending = true;
                    break;
                }
            }
            event.isUserAttending = isAttending;

            let isWaitlisted = false;
            for (let i = 0; i < event.waitlist.length; i++) {
                if (event.waitlist[i].toString() === userId) {
                    isWaitlisted = true;
                    break;
                }
            }
            event.isUserWaitlisted = isWaitlisted;
        }

        let waitlistedCount = 0;

        for (let i = 0; i < upcomingEvents.length; i++) {
            const event = upcomingEvents[i];

            if (!event.waitlist) {
                event.waitlist = [];
            }

            let isWaitlisted = false;

            for (let j = 0; j < event.waitlist.length; j++) {
                if (event.waitlist[j].toString() === userId) {
                    isWaitlisted = true;
                    break;
                }
            }

            if (isWaitlisted) {
                waitlistedCount++;
            }
        }

        const bookmarkRecords = await Bookmark.retrieveByUserId(userId);

        let userBookmarks = [];

        for (let i = 0; i < bookmarkRecords.length; i++) {
            if (bookmarkRecords[i].eventId) {
                let eventDate = new Date(bookmarkRecords[i].eventId.date);
                eventDate.setHours(0, 0, 0, 0);

                if (eventDate >= today) {
                    userBookmarks.push(bookmarkRecords[i].eventId._id.toString());
                } else {
                    await Bookmark.deleteBookmark(userId, bookmarkRecords[i].eventId._id);
                }
            }
        }

        console.log("events:", filteredEvents);
        console.log("userBookmarks:", userBookmarks);
        console.log("waitlistedCount:", waitlistedCount);

        res.render('index', {
            events: filteredEvents,
            user: userId,
            username: currentUser.username,
            currentFilter: filter,
            searchTitle: searchTitle,
            userBookmarks: userBookmarks || [],
            waitlistedCount: waitlistedCount || 0,
            successMessage: successMessage || (req.query.success === 'true' ? "Event created successfully!" : null),
            notifications: notifications,
            notificationCount: allNotifications.length
        });
    } catch (err) {
        res.status(500).send("Error: " + err.message);
    }
};

exports.createEvent = async (req, res) => {
    try {
        const { title, description, location, date, startTime, endTime, maxAttendees, rsvpDeadline } = req.body;
        const userId = req.user.id;

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const selectedDate = new Date(date);

        if (selectedDate < today) {
            return res.send("Error: You cannot create an event in the past!");
        }

        const finalDeadline = rsvpDeadline ? rsvpDeadline : date;

        const allEvents = await Event.find();
        let isDuplicate = false;
        for (let event of allEvents) {
            if (event.title.toLowerCase() === title.toLowerCase() && 
                event.location.toLowerCase() === location.toLowerCase()) {
                isDuplicate = true;
                break; 
            }
        }

        if (isDuplicate) {
            return res.send("An event with this title already exists at this location!");
        }

        await Event.create({
            title,
            description,
            location,
            date,
            startTime,
            endTime,
            organizer: userId,
            maxAttendees: maxAttendees,
            rsvpDeadline: finalDeadline
        });

        res.redirect('/events?success=true');
    } catch (err) {
        res.status(500).send("Error: " + err.message);
    }
};

exports.getEventDetails = async (req, res) => {
    try {
        console.log("Full query:", req.query);

        const eventId = req.query.eventId;
        console.log("eventId:", eventId);

        const event = await Event.findOne({ _id: eventId });
        console.log("event found:", event);

        if (!event) {
            return res.status(404).send("Details not found.");
        }

        if (!event.attendees) {
            event.attendees = [];
        }

        if (!event.waitlist) {
            event.waitlist = [];
        }

        let names = [];
        for (let i = 0; i < event.attendees.length; i++) {
            const attendee = await User.findOne({ _id: event.attendees[i] });
            if (attendee) {
                names.push(attendee.username);
            }
        }

        let waitlistNames = [];
        for (let i = 0; i < event.waitlist.length; i++) {
            const waitlistedStudent = await User.findOne({ _id: event.waitlist[i] });
            if (waitlistedStudent) {
                waitlistNames.push(waitlistedStudent.username);
            }
        }

        res.render('event-details', {
            event,
            attendeeNames: names,
            waitlistNames: waitlistNames,
            user: req.session.user.id
        });
    } catch (err) {
        console.error("getEventDetails error:", err);
        res.status(500).send("Details not found.");
    }
};

exports.editEvent = async (req, res) => { 
    try {
        const { eventId, title, description, location, date, startTime, endTime, maxAttendees } = req.body;
        const userId = req.user.id;

        const fetchedEvent = await Event.findOne({ _id: eventId });

        if (!fetchedEvent) {
            return res.status(404).send("Event not found");
        }

        const newMax = parseInt(maxAttendees);
        const currentAttendeeCount = fetchedEvent.attendees.length;

        if (newMax < currentAttendeeCount) {
            return res.send(`Error: Cannot reduce capacity to ${maxAttendees} because ${currentAttendeeCount} students are already registered!`);
        }

        while (fetchedEvent.waitlist.length > 0 && fetchedEvent.attendees.length < newMax) {
            const promotedStudentId = fetchedEvent.waitlist.shift(); 
            fetchedEvent.attendees.push(promotedStudentId);        
        }

        fetchedEvent.title = title;
        fetchedEvent.description = description;
        fetchedEvent.location = location;
        fetchedEvent.date = date;
        fetchedEvent.startTime = startTime;
        fetchedEvent.endTime = endTime;
        fetchedEvent.maxAttendees = newMax;

        await fetchedEvent.save();

        res.redirect(`/events?successMessage=${encodeURIComponent('Event updated successfully!')}`);
    } catch (err) {
        console.error(err);
        res.status(500).send("Update failed: " + err.message);
    }
};

exports.getEditEvent = async (req, res) => {
    try {
        const eventId = req.params.id;
        const userId = req.user ? req.user.id : req.session.user.id;

        const event = await Event.findById(eventId);

        if (!event) {
            return res.status(404).send("Event not found.");
        }

        if (event.organizer.toString() !== userId) {
            return res.status(403).send("Unauthorized: Only the organizer can edit this event.");
        }

        res.render('edit-event', { event });
    } catch (err) {
        res.status(500).send("Error: " + err.message);
    }
};

exports.deleteEvent = async (req, res) => {
    try {
        const { eventId } = req.body;
        const userId = req.user.id;
        
        const event = await Event.findOne({ _id: eventId });

        if (!event) {
            return res.status(404).send("Event not found.");
        }

        if (event.organizer.toString() !== userId) {
            return res.status(403).send("Unauthorized: Only the organizer can delete this.");
        }

        await Event.deleteOne({ _id: eventId });
        
        res.redirect('/events');
    } catch (err) {
        res.status(500).send("Error deleting event.");
    }
};

exports.rsvpToEvent = async (req, res) => {
    try {
        const { eventId } = req.body;
        const userId = req.user.id;

        const event = await Event.findById(eventId);

        if (!event) {
            return res.status(404).send("Event not found.");
        }

        if (!event.attendees) event.attendees = [];
        if (!event.waitlist) event.waitlist = [];

        let isRegistered = false;
        for (let i = 0; i < event.attendees.length; i++) {
            if (event.attendees[i].toString() === userId) {
                isRegistered = true;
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

        if (isRegistered || isWaitlisted) {
            return res.redirect('/events?error=already_registered');
        }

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

        if (event.attendees.length >= event.maxAttendees) {
            return res.redirect('/events?error=event_full');
        }

        event.attendees.push(userId);

        user.notifications.push({
        message: `You successfully registered for ${event.title}`
        });

        await event.save();

        await Bookmark.deleteBookmark(userId, eventId);

        return res.redirect('/events?filter=mine');
    } catch (err) {
        console.error("RSVP Error Details:", err);
        res.status(500).send("Error processing RSVP: " + err.message);
    }
};

exports.cancelRSVP = async (req, res) => {
    try {
        const { eventId } = req.body;
        const userId = req.user.id;
        const event = await Event.findOne({ _id: eventId });

        if (event.attendees.includes(userId)) {
            event.attendees = event.attendees.filter(id => id.toString() !== userId);

            if (event.waitlist && event.waitlist.length > 0) {
                const firstInLine = event.waitlist.shift(); 
                event.attendees.push(firstInLine);
                const promotedUser = await User.findById(firstInLine);

            if (promotedUser) {
                promotedUser.notifications.push({
                    message: `Good news! You have been moved from the waitlist to the attendee list for "${event.title}".`
                });
                await promotedUser.save();
            }
            }
        } 
        else if (event.waitlist && event.waitlist.includes(userId)) {
            event.waitlist = event.waitlist.filter(id => id.toString() !== userId);
        }

        await event.save();
        res.redirect('/events?filter=mine');
    } catch (err) {
        res.status(500).send("Error canceling RSVP.");
    }
};

exports.clearNotifications = async (req, res) => {
    try {
        const userId = req.user ? req.user.id : req.session.user.id;

        const user = await User.findById(userId);
        if (!user) return res.redirect('/login');

        user.notifications = [];
        await user.save();

        res.redirect('/events');
    } catch (err) {
        res.status(500).send("Error: " + err.message);
    }
};



exports.getMyEvents = async (req, res) => {
    try {
        const userId = req.user ? req.user.id : req.session.user.id;

        const myEvents = await Event.find({ organizer: userId }).sort({ date: 1 });

        res.render('my-events', {
            events: myEvents
        });
    } catch (err) {
        res.status(500).send("Error: " + err.message);
    }
};