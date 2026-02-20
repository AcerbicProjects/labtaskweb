const mongoose = require('mongoose');

const wasteLogSchema = mongoose.Schema({
    groceryItem: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'GroceryItem'
    },
    wastedQuantity: { type: Number },
    reason: {
        type: String,
        enum: ['expired', 'spoiled', 'forgotten', 'overcooked']
    },
    date: { type: Date, default: Date.now }
});

module.exports = mongoose.model('WasteLog', wasteLogSchema);
