const User = require('../models/userModel');
const GroceryItem = require('../models/groceryItemModel');
const WasteLog = require('../models/wasteLogModel');
const NutritionInfo = require('../models/nutritionInfoModel');
const Meal = require('../models/mealModel');

const loginUser = async (req, res) => {
    try {
        const { name } = req.body;
        const user = await User.findOne({ name: name });
        if (user) {
            res.json(user);
        } else {
            res.status(404).json({ message: 'User not found' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const getAllUsers = async (req, res) => {
    try {
        const users = await User.find({});
        res.json(users);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const getAllGroceryItems = async (req, res) => {
    try {
        const items = await GroceryItem.find({}).sort({ expiryDate: 1 });
        res.json(items);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const getAllWasteLogs = async (req, res) => {
    try {
        const logs = await WasteLog.find({}).populate('groceryItem').sort({ date: -1 });
        res.json(logs);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const getAllNutritionInfo = async (req, res) => {
    try {
        const info = await NutritionInfo.find({}).sort({ foodName: 1 });
        res.json(info);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const getAllMeals = async (req, res) => {
    try {
        const meals = await Meal.find({}).sort({ plannedDate: -1 });
        res.json(meals);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = {
    loginUser,
    getAllUsers,
    getAllGroceryItems,
    getAllWasteLogs,
    getAllNutritionInfo,
    getAllMeals
};
