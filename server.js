const express = require('express');
const path = require('path');
const mongoose = require('mongoose');
const dotenv = require('dotenv');

const server = express();

dotenv.config({ path: './config.env' });
server.set('view engine', 'ejs');
server.set('views', path.join(__dirname, 'views'));
server.use(express.urlencoded({ extended: true }));

const session = require('express-session');

server.use(session({
    secret: process.env.SECRET || 'mysecret',
    resave: false,
    saveUninitialized: false
}));


const authMiddleware = require('./middleware/authMiddleware');

const authRoutes = require('./routes/auth');

const accountRoutes = require('./routes/account')
server.use('/account', authMiddleware.isLoggedIn, accountRoutes)

const eventRoutes = require('./routes/events');

const bookmarkRoutes = require('./routes/bookmark'); 

const waitlistRoutes = require('./routes/waitlist');
server.use('/waitlist', waitlistRoutes);


server.get('/test', (req, res) => {
    res.send("The server is definitely working!");
});

server.use('/', authRoutes);
server.use('/events', authMiddleware.isLoggedIn, eventRoutes);
server.use('/events/bookmarks', authMiddleware.isLoggedIn, bookmarkRoutes);

server.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).send("Something broke!");
});

const port = 8080;
const hostname = '127.0.0.1';

async function startServer() {
    try {
        if (!process.env.DB) {
            throw new Error("DB connection string is missing in config.env");
        }

        await mongoose.connect(process.env.DB);
        console.log("MongoDB connected successfully");

        server.listen(port, hostname, () => {
            console.log(`Server running at http://${hostname}:${port}/login`);
        });
    } catch (error) {
        console.error("CRASH ERROR:", error.message);
        process.exit(1);
    }
}

startServer();


