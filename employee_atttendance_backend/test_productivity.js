const axios = require('axios');

async function testProductivityEndpoints() {
    const baseURL = 'http://localhost:3030';
    
    try {
        // First login to get a token
        console.log('1. Testing login...');
        const loginResponse = await axios.post(`${baseURL}/login`, {
            email: 'test@example.com',
            password: 'password123'
        });
        
        if (loginResponse.data.status === 'success') {
            const token = loginResponse.data.token;
            console.log('✓ Login successful');
            
            // Test productivity/today endpoint
            console.log('\n2. Testing /productivity/today endpoint...');
            try {
                const productivityResponse = await axios.get(`${baseURL}/productivity/today`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                console.log('✓ /productivity/today endpoint working');
                console.log('Response:', JSON.stringify(productivityResponse.data, null, 2));
            } catch (error) {
                console.log('✗ /productivity/today endpoint error:', error.response?.data || error.message);
            }
            
            // Test admin productivity endpoint (should fail for non-admin)
            console.log('\n3. Testing /admin/productivity/all endpoint...');
            try {
                const adminProductivityResponse = await axios.get(`${baseURL}/admin/productivity/all`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                console.log('✓ /admin/productivity/all endpoint working');
                console.log('Response:', JSON.stringify(adminProductivityResponse.data, null, 2));
            } catch (error) {
                console.log('✗ /admin/productivity/all endpoint error:', error.response?.data || error.message);
            }
            
        } else {
            console.log('✗ Login failed:', loginResponse.data);
        }
        
    } catch (error) {
        console.log('✗ Test failed:', error.response?.data || error.message);
    }
}

testProductivityEndpoints();
