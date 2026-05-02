const mongoose = require('mongoose');
const userSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true }, 
    role: {type: String, default: 'user'},
    password: { type: String, required: true },               
    email: { type: String, required: true },               
    dateJoined: { type: Date, default: Date.now },
    notifications: [
    {
        message: String,
        isRead: {
        type: Boolean,
        default: false
        },
        createdAt: {
        type: Date,
        default: Date.now
        }
    }
    ]           
});
module.exports = mongoose.model('User', userSchema);

