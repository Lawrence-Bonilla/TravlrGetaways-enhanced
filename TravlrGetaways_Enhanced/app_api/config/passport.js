const passport = require('passport');
const LocalStrategy = require('passport-local').Strategy;
const mongoose = require('mongoose');
const User = mongoose.model('users');

passport.use(new LocalStrategy({
        usernameField: 'email'
    },
    async (username, password, done) => { // Marked as async
        try {
            // Use await instead of callback
            const user = await User.findOne({ email: username });

            if (!user) {
                return done(null, false, {
                    message: 'Incorrect username.'
                });
            }

            if (!user.validPassword(password)) {
                return done(null, false, {
                    message: 'Incorrect password.'
                });
            }

            return done(null, user);
        } catch (err) {
            return done(err);
        }
    }
));