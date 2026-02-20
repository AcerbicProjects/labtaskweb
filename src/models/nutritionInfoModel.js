const mongoose = require('mongoose');

const nutritionInfoSchema = mongoose.Schema({
    foodName: { type: String, required: true },
    caloriesPerUnit: { type: Number, required: true },
    protein: { type: Number },
    carbs: { type: Number },
    fat: { type: Number },
    restrictedFor: [{ type: String }]
});

module.exports = mongoose.model('NutritionInfo', nutritionInfoSchema);
