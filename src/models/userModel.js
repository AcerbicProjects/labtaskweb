const mongoose = require('mongoose');

const userSchema = mongoose.Schema({
    name: { type: String, required: true },
    location: { type: String },
    householdSize: { type: Number, required: true },
    dietaryPreferences: [{ type: String }],
    dietaryRestrictions: [{ type: String }],
    height: { type: Number, required: true }, // cm
    weight: { type: Number, required: true }, // kg
    age: { type: Number, required: true },
    profileImage: {
        url: String,
        publicId: String
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('User', userSchema);
