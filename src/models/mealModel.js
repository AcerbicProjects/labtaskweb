const mongoose = require('mongoose');

const mealSchema = mongoose.Schema({
    name: { type: String },
    ingredients: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'GroceryItem'
    }],
    mealType: {
        type: String,
        enum: ['breakfast', 'lunch', 'dinner', 'snack']
    },
    plannedDate: { type: Date },
    totalCalories: { type: Number },
    cooked: { type: Boolean, default: false }
});

module.exports = mongoose.model('Meal', mealSchema);
