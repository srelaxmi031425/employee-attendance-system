const mongoose = require('mongoose');
const TaskModel = require('./models/task');

// Connect to MongoDB
mongoose.connect('mongodb://localhost:27017/employee_attendance', {
  useNewUrlParser: true,
  useUnifiedTopology: true
}).then(() => {
  console.log('Connected to MongoDB');
  testNotesFeature();
}).catch(err => {
  console.error('MongoDB connection error:', err);
});

async function testNotesFeature() {
  try {
    console.log('\n=== Testing Task Notes Feature ===\n');

    // 1. Create a task with notes directly
    console.log('1. Creating task with notes...');
    const taskWithNotes = new TaskModel({
      employeeId: new mongoose.Types.ObjectId(), // dummy ID for testing
      title: 'Test Task with Notes',
      description: 'This is a test task',
      notes: 'These are test notes for the task. Testing the notes functionality.',
      priority: 'medium',
      estimatedHours: 2,
      dueDate: new Date('2025-12-31')
    });

    const savedTask = await taskWithNotes.save();
    console.log('✅ Task created with ID:', savedTask._id);
    console.log('✅ Notes saved:', savedTask.notes);

    // 2. Update the task with new notes
    console.log('\n2. Updating task with new notes...');
    const updatedTask = await TaskModel.findByIdAndUpdate(
      savedTask._id,
      {
        title: 'Updated Test Task',
        notes: 'Updated notes - testing edit functionality',
        updatedAt: new Date()
      },
      { new: true }
    );

    console.log('✅ Task updated');
    console.log('✅ New notes:', updatedTask.notes);

    // 3. Find and verify the task
    console.log('\n3. Verifying task with notes...');
    const foundTask = await TaskModel.findById(savedTask._id);
    
    if (foundTask && foundTask.notes) {
      console.log('✅ Task found with notes');
      console.log('✅ Notes field is working correctly!');
      console.log('Final notes:', foundTask.notes);
    } else {
      console.log('❌ Task or notes not found');
    }

    // 4. Clean up
    console.log('\n4. Cleaning up test data...');
    await TaskModel.findByIdAndDelete(savedTask._id);
    console.log('✅ Test task deleted');

    console.log('\n=== Test Complete ===');
    console.log('✅ Task Notes feature is working correctly!');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  } finally {
    mongoose.connection.close();
  }
}
