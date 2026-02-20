const GroceryItem = require('../models/groceryItemModel');
const WasteLog = require('../models/wasteLogModel');

const runAnalytics = async (req, res) => {
    try {
        // 1. Forgotten Item Detection
        // Identifies items past expiry with zero consumption
        const expiredItems = await GroceryItem.find({
            expiryDate: { $lt: new Date() },
            consumptionCount: 0,
            status: 'available'
        });

        const wasteLogs = [];
        for (const item of expiredItems) {
            item.status = 'expired';
            await item.save();

            wasteLogs.push({
                groceryItem: item._id,
                wastedQuantity: item.quantity,
                reason: 'forgotten',
                date: new Date()
            });
        }

        if (wasteLogs.length > 0) {
            await WasteLog.insertMany(wasteLogs);
        }

        // 2. Smart Donation Suggestions
        // Detects items expiring within 2 days
        // Excludes frozen items
        // Marks items as donated without deletion
        const twoDaysFromNow = new Date();
        twoDaysFromNow.setDate(twoDaysFromNow.getDate() + 2);

        const donationCandidates = await GroceryItem.find({
            expiryDate: { $gt: new Date(), $lte: twoDaysFromNow },
            storageType: { $ne: 'freezer' },
            status: 'available'
        });

        const donatedItems = [];
        for (const item of donationCandidates) {
            item.status = 'donated';
            // Assuming we "perform" the donation automatically for this feature
            await item.save();
            donatedItems.push(item);
        }

        res.status(200).json({
            message: 'Analytics completed',
            summary: {
                forgottenItemsCount: expiredItems.length,
                donatedItemsCount: donatedItems.length
            },
            data: {
                forgottenItems: expiredItems,
                donatedItems: donatedItems
            }
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = { runAnalytics };
