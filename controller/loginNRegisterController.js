const User = require('../models/User');

const bcrypt = require('bcrypt');

exports.getLogin = (req, res) => {
    res.render('login');
};

exports.postLogin = async (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.send("Please key in both username and password.");
    }

    try {
        const user = await User.findOne({ username });

        if (!user) {
            return res.send("Username doesn't exist.");
        }

        const passwordMatch = await bcrypt.compare(password, user.password);

        if (!passwordMatch) {
            return res.send("Incorrect password!");
        }

        req.session.user = {
            id: user._id,
            username: user.username
        };

        res.redirect('/events');
    } catch (err) {
        res.status(500).send("Server error: " + err.message);
    }
};

exports.getLogout = (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            return res.send("Logout failed.");
        }
        res.redirect('/login');
    });
};

exports.getRegister = (req, res) => {
    res.render('register');
};

exports.postRegister = async (req, res) => {
    try {
        const { username, password, email } = req.body;

        if (!username || !password || !email) {
            return res.send("All fields (Username, Password, and Email) are required.");
        }

        const emailParts = email.split('@');
        if (emailParts.length !== 2) {
            return res.send("Invalid email format: Must contain exactly one '@'.");
        }

        const emailLower = email.toLowerCase();

        if (!emailLower.includes('smu.edu.sg')) {
            return res.send("Access Denied: You must use an SMU email address ending in smu.edu.sg.");
        }

        if (emailParts[0].trim().length === 0) {
            return res.send("Invalid email: Missing the name portion before the '@'.");
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        await User.create({
            username,
            password: hashedPassword,
            email
        });

        res.redirect('/login');
    } catch (err) {
        res.status(500).send("Registration failed: " + err.message);
    }
};