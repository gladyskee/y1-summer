const mongoose = require('mongoose');

const bookmarkSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    eventId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Event',
        required: true
    },
    note: {
        type: String,
        default: '',
        maxlength: 300
    },
    reminderDate: {
        type: Date,
        default: null
    },
    savedDate: {
        type: Date,
        default: Date.now
    }
});

const Bookmark = mongoose.model('Bookmark', bookmarkSchema, 'bookmark');

exports.retrieveByUserId = function(userId) {
    return Bookmark.find({ userId: userId }).populate('eventId');
};

exports.findBookmark = function(userId, eventId) {
    return Bookmark.findOne({ userId: userId, eventId: eventId }).populate('eventId');
};

exports.addBookmark = function(newBookmark) {
    return Bookmark.create(newBookmark);
};

exports.editBookmark = function(userId, eventId, note, reminderDate) {
    return Bookmark.updateOne(
        { userId: userId, eventId: eventId },
        { note: note, reminderDate: reminderDate }
    );
};

exports.deleteBookmark = function(userId, eventId) {
    return Bookmark.deleteOne({ userId: userId, eventId: eventId });
};

exports.clearUserBookmarks = function(userId) {
    return Bookmark.deleteMany({ userId: userId });
};