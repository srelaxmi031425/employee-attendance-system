const http = require('http');

// Helper function to make HTTP requests
function makeRequest(options, data = null) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => {
        body += chunk;
      });
      res.on('end', () => {
        try {
          const response = JSON.parse(body);
          resolve({ status: res.statusCode, data: response });
        } catch (e) {
          resolve({ status: res.statusCode, data: body });
        }
      });
    });

    req.on('error', (err) => {
      reject(err);
    });

    if (data) {
      req.write(JSON.stringify(data));
    }
    req.end();
  });
}

async function createTestUser() {
  console.log('Creating test user...\n');

  try {
    // Create an admin user
    const userData = {
      name: 'Test Admin',
      email: 'admin@test.com',
      password: 'admin123',
      role: 'admin',
      phone: '1234567890',
      workStartTime: '09:00',
      workEndTime: '18:00'
    };

    const createUserOptions = {
      hostname: 'localhost',
      port: 3030,
      path: '/signup',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      }
    };

    const createResponse = await makeRequest(createUserOptions, userData);
    console.log('Create User Status:', createResponse.status);
    console.log('Create User Response:', JSON.stringify(createResponse.data, null, 2));

    if (createResponse.status === 201) {
      console.log('✅ Test user created successfully!');
      console.log('Email: test@example.com');
      console.log('Password: test123');
    } else {
      console.log('❌ User creation failed');
    }

  } catch (error) {
    console.error('Error:', error.message);
  }
}

createTestUser();
