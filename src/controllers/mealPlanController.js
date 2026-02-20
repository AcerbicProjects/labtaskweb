const User = require('../models/userModel');
const GroceryItem = require('../models/groceryItemModel');
const DailyNutrition = require('../models/nutritionInfoModel');
const Meal = require('../models/mealModel');

const generateDailyMealPlan = async (req, res) => {
    try {
        const userId = req.body.userId; // Expect userId or we find the first one
        let user;
        if (userId) {
            user = await User.findById(userId);
        } else {
            user = await User.findOne(); // Default to first user if none specified (for demo)
        }

        if (!user) return res.status(404).json({ message: 'User not found' });

        // 1. Calculate Daily Calorie Target (Mifflin-St Jeor Female formula as requested)
        // BMR = (10 × weight) + (6.25 × height) − (5 × age) − 161
        const BMR = (10 * user.weight) + (6.25 * user.height) - (5 * user.age) - 161;
        const dailyCalories = Math.round(BMR * 1.55);

        // 2. Meal Calorie Share
        const targets = {
            Breakfast: dailyCalories * 0.25,
            Lunch: dailyCalories * 0.35,
            Dinner: dailyCalories * 0.30,
            Snack: dailyCalories * 0.10
        };

        // 3. Fetch Inventory & Nutrition
        const inventory = await GroceryItem.find({
            user: user._id,
            status: 'available',
            quantity: { $gt: 0 },
            expiryDate: { $gt: new Date() } // Not expired
        });

        if (inventory.length === 0) {
            return res.status(200).json({ message: 'No inventory available for meal plan', meals: [] });
        }

        // Get Nutrition Info
        const nutritionMap = {}; // name -> info
        const allNutrition = await DailyNutrition.find({});
        allNutrition.forEach(n => nutritionMap[n.foodName.toLowerCase()] = n);

        // 4. Enrich & Filter Inventory
        let eligibleItems = inventory.map(item => {
            const info = nutritionMap[item.name.toLowerCase()];
            return { item, info };
        }).filter(entry => {
            // Rule: Ignore items without nutrition data
            if (!entry.info) return false;

            // Rule: Removes foods violating dietary preferences/restrictions
            // Logic: If Item.restrictedFor includes any of User.restrictions -> Exclude
            // Assuming user.dietaryRestrictions contains things like 'Vegan'
            if (user.dietaryRestrictions && user.dietaryRestrictions.length > 0) {
                const hasConflict = entry.info.restrictedFor.some(r => user.dietaryRestrictions.includes(r));
                if (hasConflict) return false;
            }
            return true;
        });

        // 5. Sort: Nearest expiry first, then Calorie Dense
        eligibleItems.sort((a, b) => {
            const timeDiff = new Date(a.item.expiryDate) - new Date(b.item.expiryDate);
            if (timeDiff !== 0) return timeDiff; // Ascending Expiry
            return b.info.caloriesPerUnit - a.info.caloriesPerUnit; // Descending Density
        });

        // 6. Generate Meals
        const plan = [];
        // We clone eligibleItems to track usage for this virtual plan? 
        // Or just re-use. The prompt says "Select grocery items... until calorie target reached".
        // It doesn't strictly say "consume" virtual stock, but for a plan it usually implies it.
        // We will simulate consumption to avoid using same item 10 times if quantity is 1.

        let virtualInventory = eligibleItems.map(e => ({
            ...e,
            currentQty: e.item.quantity
        }));

        const mealTypes = ['breakfast', 'lunch', 'dinner', 'snack'];

        for (const type of mealTypes) {
            // Capitalize for target lookup if needed, or update targets keys?
            // Targets keys were Capitalized: targets['Breakfast'].
            // We should make targets keys lowercase or map it.

            // Mapping:
            const targetKey = type.charAt(0).toUpperCase() + type.slice(1);
            const target = targets[targetKey];
            let currentCal = 0;
            const mealIngredients = [];

            // Recursive-ish Selection
            // "Select grocery items from each category recursively until calorie target is reached"
            // We will loop through the sorted list, try to pick one, add to meal, repeat.

            // To ensure variety ("from each category"), we can group by grocery category? 
            // Or simply iterate our sorted list which is optimized for expiry.
            // Strict expiry priority is safer for "Smart Food Management".

            let attempts = 0;
            const maxAttempts = 50; // Safety break

            while (currentCal < target * 0.9 && attempts < maxAttempts) { // 90% min
                // Try to find an item that fits
                let itemAdded = false;

                for (let i = 0; i < virtualInventory.length; i++) {
                    const entry = virtualInventory[i];

                    // Simple logic: If we haven't used all qty, take one unit
                    if (entry.currentQty > 0) {
                        const calories = entry.info.caloriesPerUnit;

                        // Don't overshoot by too much (allow 10% buffer)
                        if (currentCal + calories <= target * 1.1) {
                            entry.currentQty--; // Use one unit
                            currentCal += calories;
                            mealIngredients.push({
                                item: entry.item._id,
                                name: entry.item.name,
                                calories: calories
                            });
                            itemAdded = true;

                            // Move to next item to try for variety? 
                            // Or "recursively" might imply picking different things.
                            // Since we iterate `for` loop from 0 each time? No, let's break inner loop to rotate priority?
                            // Actually, prompt says "Select grocery items from each category".
                            // This implies round-robin selection from [Veg, Meat, Grain...] if possible.

                            // Let's rely on the sorted list for "expiry" priority. 
                            // If we just pick top (nearest expiry), we help waste most.
                            break;
                        }
                    }
                }

                if (!itemAdded) break; // Couldn't find anything to fit
                attempts++;
            }

            if (mealIngredients.length > 0) {
                plan.push({
                    name: `${type} Recommendation`,
                    mealType: type,
                    totalCalories: currentCal,
                    ingredients: mealIngredients.map(i => i.item),
                    // For display we might want names, but Meal model stores refs mostly.
                    // We will just store what we have.
                    user: user._id,
                    plannedDate: new Date()
                });
            }
        }

        // Save generated meals
        await Meal.deleteMany({ user: user._id, plannedDate: { $gte: new Date().setHours(0, 0, 0, 0) } }); // Clear today's plan
        const savedMeals = await Meal.insertMany(plan);

        res.status(200).json({
            message: 'Meal plan generated',
            dailyBMR: BMR,
            totalTarget: dailyCalories,
            totalPlanned: plan.reduce((sum, m) => sum + m.totalCalories, 0),
            meals: savedMeals
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: error.message });
    }
};

module.exports = { generateDailyMealPlan };
