const mongoose = require('mongoose');

const dailyNutritionLogSchema = mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    date: { type: Date },
    totalCaloriesPlanned: { type: Number },
    meals: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Meal'
    }],
    metCalorieTarget: { type: Boolean }
});

module.exports = mongoose.model('DailyNutritionLog', dailyNutritionLogSchema);
