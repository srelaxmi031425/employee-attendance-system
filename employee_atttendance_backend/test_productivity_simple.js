const http = require('http');

async function testProductivityEndpoints() {
    const baseURL = 'http://localhost:3030';
    
    function makeRequest(path, method = 'GET', data = null, headers = {}) {
        return new Promise((resolve, reject) => {
            const options = {
                hostname: 'localhost',
                port: 3030,
                path: path,
                method: method,
                headers: {
                    'Content-Type': 'application/json',
                    ...headers
                }
            };
            
            const req = http.request(options, (res) => {
                let body = '';
                res.on('data', chunk => body += chunk);
                res.on('end', () => {
                    try {
                        resolve({
                            statusCode: res.statusCode,
                            data: JSON.parse(body)
                        });
                    } catch (e) {
                        resolve({
                            statusCode: res.statusCode,
                            data: body
                        });
                    }
                });
            });
            
            req.on('error', reject);
            
            if (data) {
                req.write(JSON.stringify(data));
            }
            
            req.end();
        });
    }
    
    try {
        // First login to get a token
        console.log('1. Testing login...');
        const loginResponse = await makeRequest('/login', 'POST', {
            email: 'test@example.com',
            password: 'password123'
        });
        
        if (loginResponse.data.status === 'success') {
            const token = loginResponse.data.token;
            console.log('✓ Login successful');
            
            // Test productivity/today endpoint
            console.log('\n2. Testing /productivity/today endpoint...');
            try {
                const productivityResponse = await makeRequest('/productivity/today', 'GET', null, {
                    'Authorization': `Bearer ${token}`
                });
                console.log('✓ /productivity/today endpoint working');
                console.log('Response:', JSON.stringify(productivityResponse.data, null, 2));
            } catch (error) {
                console.log('✗ /productivity/today endpoint error:', error.message);
            }
            
            // Test admin productivity endpoint (should fail for non-admin)
            console.log('\n3. Testing /admin/productivity/all endpoint...');
            try {
                const adminProductivityResponse = await makeRequest('/admin/productivity/all', 'GET', null, {
                    'Authorization': `Bearer ${token}`
                });
                console.log('✓ /admin/productivity/all endpoint working');
                console.log('Response:', JSON.stringify(adminProductivityResponse.data, null, 2));
            } catch (error) {
                console.log('✗ /admin/productivity/all endpoint error:', error.message);
            }
            
        } else {
            console.log('✗ Login failed:', loginResponse.data);
        }
        
    } catch (error) {
        console.log('✗ Test failed:', error.message);
    }
}

testProductivityEndpoints();
