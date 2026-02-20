const http = require('http');

console.log('Running API Tests...');

const postRequest = (path, data) => {
    return new Promise((resolve, reject) => {
        const options = {
            hostname: 'localhost',
            port: 5000,
            path: path,
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
        };

        const req = http.request(options, (res) => {
            let body = '';
            res.on('data', (chunk) => body += chunk);
            res.on('end', () => {
                try {
                    const parsed = JSON.parse(body);
                    resolve({ status: res.statusCode, body: parsed });
                } catch (e) {
                    // Try parsing as text if JSON fails
                    resolve({ status: res.statusCode, body: body });
                }
            });
        });

        req.on('error', (e) => reject(e));
        if (data) {
            req.write(JSON.stringify(data));
        }
        req.end();
    });
};

const getRequest = (path) => {
    return new Promise((resolve, reject) => {
        const options = {
            hostname: 'localhost',
            port: 5000,
            path: path,
            method: 'GET',
        };

        const req = http.request(options, (res) => {
            let body = '';
            res.on('data', (chunk) => body += chunk);
            res.on('end', () => {
                try {
                    const parsed = JSON.parse(body);
                    resolve({ status: res.statusCode, body: parsed });
                } catch (e) {
                    resolve({ status: res.statusCode, body: body });
                }
            });
        });

        req.on('error', (e) => reject(e));
        req.end();
    });
};

const runTests = async () => {
    try {
        console.log('\n--- 1. Seed Data ---');
        const seedRes = await postRequest('/api/seed');
        console.log(`Status: ${seedRes.status}`);
        console.log(seedRes.body.message);

        console.log('\n--- 2. Login User ---');
        const loginRes = await postRequest('/api/login', { name: 'Demo User' });
        console.log(`Status: ${loginRes.status}`);
        if (loginRes.status === 200) {
            console.log(`User Logged In: ${loginRes.body.name} (ID: ${loginRes.body._id})`);
            const userId = loginRes.body._id;

            console.log('\n--- 3. Get Users ---');
            const usersRes = await getRequest('/api/users');
            console.log(`Status: ${usersRes.status}, Count: ${usersRes.body.length}`);

            console.log('\n--- 4. Get Grocery Items ---');
            const groceryRes = await getRequest('/api/grocery-items');
            console.log(`Status: ${groceryRes.status}, Count: ${groceryRes.body.length}`);

            console.log('\n--- 5. Get Waste Logs ---');
            const wasteRes = await getRequest('/api/waste-logs');
            console.log(`Status: ${wasteRes.status}, Count: ${wasteRes.body.length}`);

            console.log('\n--- 6. Get Nutrition Info ---');
            const nutritionRes = await getRequest('/api/nutrition-info');
            console.log(`Status: ${nutritionRes.status}, Count: ${nutritionRes.body.length}`);

            console.log('\n--- 7. Get Meals ---');
            const mealsResHeaders = await getRequest('/api/meals');
            console.log(`Status: ${mealsResHeaders.status}, Count: ${mealsResHeaders.body.length}`);

            console.log('\n--- 8. Run Analytics ---');
            const analyticsRes = await postRequest('/api/analytics');
            console.log(`Status: ${analyticsRes.status}`);
            console.log(`Message: ${analyticsRes.body.message}`);

            console.log('\n--- 9. Generate Meal Plan ---');
            const mealPlanRes = await postRequest('/api/meal-plan', {
                userId: userId,
                targetDate: '2023-10-27'
            });
            console.log(`Status: ${mealPlanRes.status}`);
            if (mealPlanRes.body.message) console.log(mealPlanRes.body.message);
            else if (mealPlanRes.body.meals) console.log(`Generated ${mealPlanRes.body.meals.length} meals`);

        } else {
            console.error('Login failed, skipping authenticated tests.');
        }

    } catch (error) {
        console.error('Test Error:', error);
    }
};

runTests();
