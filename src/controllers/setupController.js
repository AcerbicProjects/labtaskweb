const User = require('../models/userModel');
const GroceryItem = require('../models/groceryItemModel');
const WasteLog = require('../models/wasteLogModel');
const DailyNutrition = require('../models/nutritionInfoModel');
const Meal = require('../models/mealModel');

const seedData = async (req, res) => {
    try {
        await User.deleteMany({});
        await GroceryItem.deleteMany({});
        await WasteLog.deleteMany({});
        await DailyNutrition.deleteMany({});
        await Meal.deleteMany({});

        // Seed Nutrition Info matching categories
        const nutritionData = [
            { foodName: 'Spinach', caloriesPerUnit: 23, restrictedFor: [] }, // per 100g/unit approx
            { foodName: 'Carrots', caloriesPerUnit: 41, restrictedFor: [] },
            { foodName: 'Broccoli', caloriesPerUnit: 34, restrictedFor: [] },
            { foodName: 'Apples', caloriesPerUnit: 52, restrictedFor: [] },
            { foodName: 'Bananas', caloriesPerUnit: 89, restrictedFor: [] },
            { foodName: 'Milk', caloriesPerUnit: 42, restrictedFor: ['Lactose Intolerant', 'Vegan'] },
            { foodName: 'Cheese', caloriesPerUnit: 402, restrictedFor: ['Lactose Intolerant', 'Vegan'] },
            { foodName: 'Salmon', caloriesPerUnit: 208, restrictedFor: ['Vegetarian', 'Vegan'] },
            { foodName: 'Chicken Breast', caloriesPerUnit: 165, restrictedFor: ['Vegetarian', 'Vegan'] },
            { foodName: 'Rice', caloriesPerUnit: 130, restrictedFor: [] },
            { foodName: 'Pasta', caloriesPerUnit: 131, restrictedFor: ['Gluten Free'] },
            { foodName: 'Chips', caloriesPerUnit: 500, restrictedFor: [] } // high cal
        ];
        await DailyNutrition.insertMany(nutritionData);

        const user = await User.create({
            name: 'Demo User',
            email: 'demo@example.com',
            password: 'password123',
            height: 175,
            weight: 70,
            age: 30,
            gender: 'male',
            activityLevel: 'moderate',
            dietaryPreferences: ['none'],
            healthGoals: ['maintain'],
            householdSize: 4
        });

        const categories = {
            vegetable: ['Spinach', 'Carrots', 'Broccoli', 'Bell Peppers', 'Onions', 'Kale', 'Tomatoes'],
            fruit: ['Apples', 'Bananas', 'Berries', 'Oranges', 'Grapes', 'Mango'],
            dairy: ['Milk', 'Cheese', 'Yogurt', 'Butter', 'Cream'],
            meat: ['Chicken Breast', 'Salmon', 'Ground Beef', 'Turkey', 'Pork Chops'],
            grain: ['Rice', 'Quinoa', 'Pasta', 'Bread', 'Oats'],
            snack: ['Chips', 'Nuts', 'Chocolate', 'Cookies']
        };

        const storageTypes = ['fridge', 'pantry', 'freezer'];
        const units = ['pcs', 'kg', 'g', 'litre'];

        const generateItem = (overrides = {}) => {
            const categoryKeys = Object.keys(categories);
            const category = overrides.category || categoryKeys[Math.floor(Math.random() * categoryKeys.length)];
            const items = categories[category];
            const name = items[Math.floor(Math.random() * items.length)];

            return {
                user: user._id,
                name: name,
                category: category,
                quantity: Math.floor(Math.random() * 10) + 1,
                unit: units[Math.floor(Math.random() * units.length)],
                purchaseDate: new Date(),
                expiryDate: new Date(), // Set later
                storageType: storageTypes[Math.floor(Math.random() * storageTypes.length)],
                consumptionCount: 0,
                status: 'available',
                ...overrides
            };
        };

        const items = [];

        // 1. Create Forgotten Items (Expired, not consumed)
        for (let i = 0; i < 8; i++) {
            const daysAgo = Math.floor(Math.random() * 30) + 1;
            const date = new Date();
            date.setDate(date.getDate() - daysAgo);

            items.push(generateItem({
                expiryDate: date,
                consumptionCount: 0,
                status: 'available'
            }));
        }

        // 2. Create Donation Candidates (Expiring soon, not frozen)
        for (let i = 0; i < 5; i++) {
            // Expire in 1-2 days
            const daysFuture = Math.floor(Math.random() * 2) + 1;
            const date = new Date();
            date.setDate(date.getDate() + daysFuture);

            items.push(generateItem({
                expiryDate: date,
                quantity: Math.floor(Math.random() * 10) + 5, // High quantity
                storageType: Math.random() > 0.5 ? 'pantry' : 'fridge', // Not freezer
                status: 'available'
            }));
        }

        // 3. Create Fresh Inventory (Good for meal plans)
        for (let i = 0; i < 15; i++) {
            const daysFuture = Math.floor(Math.random() * 60) + 7;
            const date = new Date();
            date.setDate(date.getDate() + daysFuture);

            items.push(generateItem({
                expiryDate: date,
                consumptionCount: Math.floor(Math.random() * 5),
                status: 'available'
            }));
        }

        await GroceryItem.insertMany(items);

        res.status(201).json({
            message: 'Data seeded successfully with randomized analytics scenarios',
            user: { email: user.email, password: 'password123' }
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = { seedData };
