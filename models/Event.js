const mongoose = require('mongoose');
const eventSchema = new mongoose.Schema({
    title: { type: String, required: true },                  
    description: { type: String, required: true },            
    date: { type: Date, required: true }, 
    startTime: { type: String, required: true },  
    endTime: { type: String, required: true },  
    rsvpDeadline: { type: Date },                  
    location: { type: String, required: true },               
    organizer: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, 
    attendees: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    waitlist: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    maxAttendees: { type: Number, default: 3 }, 
    updatedAt: { type: Date, default: Date.now }
    
});
module.exports = mongoose.model('Event', eventSchema);