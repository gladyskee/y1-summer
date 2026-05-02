const Event = require('../models/Event');
const Bookmark = require('../models/bookmark');

exports.toggleBookmark = async (req, res) => {
    try {
        const { eventId } = req.body;
        const userId = req.user.id;

        const eventData = await Event.findById(eventId);

        if (!eventData) {             // if event is in the past
            return res.status(404).send("Event not found.");
        }

        const existingBookmark = await Bookmark.findBookmark(userId, eventId);

        if (existingBookmark) {               // what does this do? does this demostrate the removal of a bookmark when the user clicks on save interest button?
            await Bookmark.deleteBookmark(userId, eventId);
        } else {
            await Bookmark.addBookmark({
                userId: userId,
                eventId: eventId,
                note: '',
                reminderDate: null
            });
        }

        return res.redirect('/events/bookmarks');
    } catch (err) {
        console.error(err);
        res.status(500).send("Error updating bookmark.");
    }
};

exports.getBookmarks = async (req, res) => {
    try {
        const userId = req.user.id;
        const { searchTitle, searchDate, error } = req.query;
        let errorMsg = '';

        if (error === 'invalidReminder') {
            errorMsg = "Reminder date cannot be after the event date.";
        } else if (error === 'noteTooLong') {
            errorMsg = "Note cannot exceed 300 characters.";
        } else if (error === 'pastReminder') {
            errorMsg = "Reminder date cannot be in the past.";
        }

        const bookmarkRecords = await Bookmark.retrieveByUserId(userId);

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const now = new Date();
        const validBookmarks = [];

        for (let i = 0; i < bookmarkRecords.length; i++) {
            const bookmark = bookmarkRecords[i];
            const event = bookmark.eventId;

            if (!event) {
                continue;
            }

            let eventDate = new Date(event.date);
            eventDate.setHours(0, 0, 0, 0);

            if (eventDate >= today) {
                let keepBookmark = true;

                if (searchTitle) {
                    const titleLower = event.title.toLowerCase();
                    const searchLower = searchTitle.toLowerCase();

                    if (titleLower.indexOf(searchLower) === -1) {
                        keepBookmark = false;
                    }
                }

                if (searchDate) {
                    const bookmarkDate = new Date(event.date).toISOString().split('T')[0];
                    if (bookmarkDate !== searchDate) {
                        keepBookmark = false;
                    }
                }

                if (keepBookmark) {
                    if (bookmark.reminderDate) {
                        const reminderTime = new Date(bookmark.reminderDate);
                        const diffMs = reminderTime - now;
                        const diffHours = diffMs / (1000 * 60 * 60);

                        if (reminderTime <= now) {
                            bookmark.reminderDue = true;
                            bookmark.reminderLevel = 'due';
                        } else if (diffHours <= 24) {
                            bookmark.reminderDue = false;
                            bookmark.reminderLevel = 'soon';
                        } else {
                            bookmark.reminderDue = false;
                            bookmark.reminderLevel = 'normal';
                        }
                    } else {
                        bookmark.reminderDue = false;
                        bookmark.reminderLevel = 'none';
                    }

                    validBookmarks.push(bookmark);
                }
            } else {
                await Bookmark.deleteBookmark(userId, event._id);
            }
        }

        validBookmarks.sort((a, b) => {
            const aReminder = a.reminderDate ? new Date(a.reminderDate) : null;
            const bReminder = b.reminderDate ? new Date(b.reminderDate) : null;

            const aDue = aReminder && aReminder <= now;
            const bDue = bReminder && bReminder <= now;

            if (aDue && !bDue) return -1;
            if (!aDue && bDue) return 1;

            if (aReminder && bReminder) {
                return aReminder - bReminder;
            }

            if (aReminder && !bReminder) return -1;
            if (!aReminder && bReminder) return 1;

            return 0;
        });

        return res.render('bookmarks', {
            bookmarks: validBookmarks,
            searchTitle: searchTitle || '',
            searchDate: searchDate || '',
            errorMsg: errorMsg || ''
        });
    } catch (err) {
        console.error(err);
        return res.status(500).send("Error fetching bookmarks.");
    }
};

exports.clearAllBookmarks = async (req, res) => {
    try {
        const userId = req.user.id;

        await Bookmark.clearUserBookmarks(userId);

        res.redirect('/events/bookmarks');
    } catch (err) {
        console.error(err);
        res.status(500).send("Error clearing bookmarks: " + err.message);
    }
};

exports.updateBookmark = async (req, res) => {
    try {
        const userId = req.user.id;
        const { eventId, note, reminderDate } = req.body;

        const eventData = await Event.findById(eventId);

        if (!eventData) {
            return res.redirect('/events/bookmarks?error=invalidEvent');
        }

        if (note && note.length > 300) {
            return res.redirect('/events/bookmarks?error=noteTooLong');
        }

        if (reminderDate) {
            const selected = new Date(reminderDate);
            const now = new Date();

            if (isNaN(selected.getTime())) {
                return res.redirect('/events/bookmarks?error=invalidReminder');
            }

            if (selected < now) {
                return res.redirect('/events/bookmarks?error=pastReminder');
            }

            const eventDateTime = new Date(eventData.date);
            if (eventData.startTime) {
                const parts = eventData.startTime.split(':');
                if (parts.length >= 2) {
                    eventDateTime.setHours(parseInt(parts[0]), parseInt(parts[1]), 0, 0);
                }
            } else {
                eventDateTime.setHours(23, 59, 59, 999);
            }

            if (selected > eventDateTime) {
                return res.redirect('/events/bookmarks?error=invalidReminder');
            }
        }

        await Bookmark.editBookmark(
            userId,
            eventId,
            note || '',
            reminderDate || null
        );

        return res.redirect('/events/bookmarks');
    } catch (err) {
        console.error(err);
        return res.status(500).send("Error updating bookmark.");
    }
};