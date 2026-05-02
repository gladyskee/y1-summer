const User = require('../models/User');
const Event = require('../models/Event');
const Bookmark = require('../models/bookmark');
const bcrypt = require('bcrypt');

exports.getAccountPage = async (req, res) => {
    try {
        const userId = req.user.id;
        const user = await User.findById(userId);

        if (!user) {
            return res.redirect('/login');
        }

        res.render('account', {
            user,
            successMessage: null,
            errorMessage: null
        });
    } catch (err) {
        console.error(err);
        res.status(500).send("Error loading account page.");
    }
};

exports.updateAccount = async (req, res) => {
    try {
        const userId = req.user.id;
        const { username, email, password } = req.body;

        const user = await User.findById(userId);

        if (!user) {
            return res.redirect('/login');
        }

        if (!username || !email) {
            return res.render('account', {
                user,
                successMessage: null,
                errorMessage: "Username and email are required."
            });
        }

        const emailParts = email.split('@');

        if (emailParts.length !== 2 || !email.toLowerCase().includes('smu.edu.sg')) {
            return res.render('account', {
                user,
                successMessage: null,
                errorMessage: "Please use a valid SMU email address."
            });
        }

        const existingUser = await User.findOne({ username: username });

        if (existingUser && existingUser._id.toString() !== userId) {
            return res.render('account', {
                user,
                successMessage: null,
                errorMessage: "Username is already taken."
            });
        }

        user.username = username;
        user.email = email;

        if (password && password.trim() !== '') {
            user.password = await bcrypt.hash(password, 10);
        }

        await user.save();

        req.session.user.username = user.username;

        res.render('account', {
            user,
            successMessage: "Account updated successfully!",
            errorMessage: null
        });
    } catch (err) {
        console.error(err);
        res.status(500).send("Error updating account.");
    }
};

exports.deleteAccount = async (req, res) => {
    try {
        const userId = req.user.id;

        const allBookmarks = await Bookmark.retrieveByUserId(userId);

        for (let i = 0; i < allBookmarks.length; i++) {
            const bookmark = allBookmarks[i];
            if (bookmark.eventId) {
                await Bookmark.deleteBookmark(userId, bookmark.eventId._id);
            }
        }

        const allEvents = await Event.find();

        for (let i = 0; i < allEvents.length; i++) {
            const event = allEvents[i];

            if (!event.attendees) {
                event.attendees = [];
            }

            if (!event.waitlist) {
                event.waitlist = [];
            }

            if (event.organizer && event.organizer.toString() === userId) {
                await Event.deleteOne({ _id: event._id });
                continue;
            }

            let newAttendees = [];
            for (let j = 0; j < event.attendees.length; j++) {
                if (event.attendees[j].toString() !== userId) {
                    newAttendees.push(event.attendees[j]);
                }
            }
            event.attendees = newAttendees;

            let newWaitlist = [];
            for (let j = 0; j < event.waitlist.length; j++) {
                if (event.waitlist[j].toString() !== userId) {
                    newWaitlist.push(event.waitlist[j]);
                }
            }
            event.waitlist = newWaitlist;

            await event.save();
        }

        await User.deleteOne({ _id: userId });

        req.session.destroy((err) => {
            if (err) {
                return res.send("Account deleted, but logout failed.");
            }

            res.redirect('/register');
        });
    } catch (err) {
        console.error(err);
        res.status(500).send("Error deleting account.");
    }
};