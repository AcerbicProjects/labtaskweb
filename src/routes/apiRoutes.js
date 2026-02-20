const express = require('express');
const router = express.Router();
const { runAnalytics } = require('../controllers/analyticsController');
const { generateDailyMealPlan } = require('../controllers/mealPlanController');
const { seedData } = require('../controllers/setupController');

const {
    loginUser,
    getAllUsers,
    getAllGroceryItems,
    getAllWasteLogs,
    getAllNutritionInfo,
    getAllMeals
} = require('../controllers/modelController');

router.post('/analytics', runAnalytics);
router.post('/meal-plan', generateDailyMealPlan);
router.post('/seed', seedData);

// Model Access Routes
router.post('/login', loginUser);
router.get('/users', getAllUsers);
router.get('/grocery-items', getAllGroceryItems);
router.get('/waste-logs', getAllWasteLogs);
router.get('/nutrition-info', getAllNutritionInfo);
router.get('/meals', getAllMeals);

module.exports = router;
