const http = require('http');

// Test data
const testData = {
  email: 'admin@test.com',
  password: 'admin123'
};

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

async function testNotesFeature() {
  console.log('Testing Task Notes Feature...\n');

  try {
    // 1. Login to get token
    console.log('1. Logging in...');
    const loginOptions = {
      hostname: 'localhost',
      port: 3030,
      path: '/login',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      }
    };

    const loginResponse = await makeRequest(loginOptions, testData);
    console.log('Login Status:', loginResponse.status);
    console.log('Login Response:', JSON.stringify(loginResponse.data, null, 2));
    
    if (loginResponse.status !== 200) {
      console.log('Login failed:', loginResponse.data);
      return;
    }

    const token = loginResponse.data.token || loginResponse.data.data?.token;
    console.log('Token extracted:', token ? 'Yes' : 'No');
    if (!token) {
      console.log('❌ No token found in response');
      return;
    }
    console.log('Login successful!\n');

    // 2. Create a task with notes
    console.log('2. Creating task with notes...');
    const taskData = {
      title: 'Test Task with Notes',
      description: 'This is a test task',
      notes: 'These are test notes for the task. Testing the notes functionality.',
      priority: 'medium',
      estimatedHours: 2,
      dueDate: '2025-12-31'
    };

    const createTaskOptions = {
      hostname: 'localhost',
      port: 3030,
      path: '/tasks',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      }
    };

    const createResponse = await makeRequest(createTaskOptions, taskData);
    console.log('Create Task Status:', createResponse.status);
    console.log('Create Task Response:', createResponse.data);

    if (createResponse.status === 201) {
      const taskId = createResponse.data.data._id;
      console.log('Task created with ID:', taskId, '\n');

      // 3. Get tasks to verify notes are saved
      console.log('3. Fetching tasks to verify notes...');
      const getTasksOptions = {
        hostname: 'localhost',
        port: 3030,
        path: '/tasks',
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      };

      const getTasksResponse = await makeRequest(getTasksOptions);
      console.log('Get Tasks Status:', getTasksResponse.status);
      
      if (getTasksResponse.status === 200) {
        const tasks = getTasksResponse.data.data;
        const createdTask = tasks.find(t => t._id === taskId);
        
        if (createdTask) {
          console.log('Task found:', createdTask.title);
          console.log('Task notes:', createdTask.notes || 'No notes found');
          
          if (createdTask.notes === taskData.notes) {
            console.log('✅ Notes field is working correctly!\n');
          } else {
            console.log('❌ Notes field mismatch!\n');
          }
        } else {
          console.log('❌ Created task not found in list!\n');
        }
      }

      // 4. Update the task with new notes
      console.log('4. Updating task with new notes...');
      const updateData = {
        title: 'Updated Test Task',
        description: 'Updated description',
        notes: 'Updated notes - testing edit functionality',
        priority: 'high',
        estimatedHours: 3,
        status: 'in-progress'
      };

      const updateTaskOptions = {
        hostname: 'localhost',
        port: 3030,
        path: `/tasks/${taskId}`,
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      };

      const updateResponse = await makeRequest(updateTaskOptions, updateData);
      console.log('Update Task Status:', updateResponse.status);
      console.log('Update Task Response:', updateResponse.data);

      if (updateResponse.status === 200) {
        console.log('✅ Task update with notes successful!\n');
        
        // 5. Verify the update
        console.log('5. Verifying updated notes...');
        const verifyResponse = await makeRequest(getTasksOptions);
        
        if (verifyResponse.status === 200) {
          const updatedTasks = verifyResponse.data.data;
          const updatedTask = updatedTasks.find(t => t._id === taskId);
          
          if (updatedTask && updatedTask.notes === updateData.notes) {
            console.log('✅ Notes update verified successfully!');
          } else {
            console.log('❌ Notes update verification failed!');
          }
        }
      }
    }

  } catch (error) {
    console.error('Test failed with error:', error.message);
  }
}

// Run the test
testNotesFeature();
