const mongoose = require('mongoose');

const timeEntrySchema = new mongoose.Schema({
    startTime: {
        type: Date,
        required: true
    },
    endTime: {
        type: Date
    },
    duration: {
        type: Number, // in minutes
        default: 0
    },
    notes: {
        type: String,
        default: ''
    },
    date: {
        type: Date,
        default: Date.now
    }
});

const taskSchema = new mongoose.Schema({
    employeeId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'employe',
        required: true
    },
    title: {
        type: String,
        required: true,
        trim: true
    },
    description: {
        type: String,
        trim: true
    },
    notes: {
        type: String,
        default: '',
        trim: true
    },
    status: {
        type: String,
        enum: ['pending', 'in-progress', 'completed', 'cancelled'],
        default: 'pending'
    },
    priority: {
        type: String,
        enum: ['low', 'medium', 'high'],
        default: 'medium'
    },
    estimatedHours: {
        type: Number,
        default: 0
    },
    actualHours: {
        type: Number,
        default: 0
    },
    timeEntries: [timeEntrySchema],
    isTimerRunning: {
        type: Boolean,
        default: false
    },
    timerStartTime: {
        type: Date
    },
    dueDate: {
        type: Date
    },
    completedAt: {
        type: Date
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
});

// Index for efficient queries
taskSchema.index({ employeeId: 1, status: 1 });
taskSchema.index({ employeeId: 1, createdAt: -1 });
taskSchema.index({ employeeId: 1, dueDate: 1 });

// Pre-save middleware to update timestamps
taskSchema.pre('save', function(next) {
    this.updatedAt = new Date();
    if (this.status === 'completed' && !this.completedAt) {
        this.completedAt = new Date();
    }
    next();
});

// Method to calculate total time spent on task
taskSchema.methods.calculateTotalTime = function() {
    let totalMinutes = 0;
    
    // Add completed time entries
    this.timeEntries.forEach(entry => {
        totalMinutes += entry.duration;
    });
    
    // Add currently running timer if any
    if (this.isTimerRunning && this.timerStartTime) {
        const now = new Date();
        const runningMinutes = Math.floor((now - this.timerStartTime) / (1000 * 60));
        totalMinutes += runningMinutes;
    }
    
    this.actualHours = Math.round((totalMinutes / 60) * 100) / 100; // Round to 2 decimal places
    return this.actualHours;
};

// Method to start timer
taskSchema.methods.startTimer = function() {
    if (this.isTimerRunning) {
        throw new Error('Timer is already running');
    }
    
    this.isTimerRunning = true;
    this.timerStartTime = new Date();
    this.status = 'in-progress';
    return this.save();
};

// Method to stop timer
taskSchema.methods.stopTimer = function(notes = '') {
    if (!this.isTimerRunning) {
        throw new Error('No timer is running');
    }
    
    const endTime = new Date();
    const duration = Math.floor((endTime - this.timerStartTime) / (1000 * 60)); // in minutes
    
    // Add time entry
    this.timeEntries.push({
        startTime: this.timerStartTime,
        endTime: endTime,
        duration: duration,
        notes: notes,
        date: new Date()
    });
    
    this.isTimerRunning = false;
    this.timerStartTime = undefined;
    
    // Recalculate total time
    this.calculateTotalTime();
    
    return this.save();
};

// Method to pause timer (same as stop but with different intent)
taskSchema.methods.pauseTimer = function(notes = '') {
    return this.stopTimer(notes);
};

// Static method to get active tasks
taskSchema.statics.getActiveTasks = function(employeeId) {
    return this.find({ 
        employeeId: employeeId, 
        status: { $in: ['pending', 'in-progress'] }
    }).sort({ createdAt: -1 });
};

// Static method to get tasks with running timers
taskSchema.statics.getTasksWithRunningTimers = function(employeeId) {
    return this.find({ 
        employeeId: employeeId, 
        isTimerRunning: true 
    });
};

module.exports = mongoose.model('Task', taskSchema);
