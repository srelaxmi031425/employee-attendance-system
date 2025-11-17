const Mongoose = require("mongoose")

const attendanceSchema = Mongoose.Schema({
    employeeId: {
        type: Mongoose.Schema.Types.ObjectId,
        ref: 'employe',
        required: true
    },
    date: {
        type: Date,
        required: true
    },
    checkIn: {
        type: Date,
        required: true
    },
    checkOut: {
        type: Date
    },
    checkInLocation: {
        type: String,
        default: "Office"
    },
    checkOutLocation: {
        type: String,
        default: "Office"
    },
    duration: {
        type: Number, // in minutes
        default: 0
    },
    status: {
        type: String,
        enum: ['checked-in', 'checked-out', 'pending'],
        default: 'checked-in'
    },
    notes: {
        type: String
    }
}, {
    timestamps: true
})

// Index for unique attendance record per employee per day
attendanceSchema.index({ employeeId: 1, date: 1 }, { unique: true })

// Pre-save middleware to calculate duration when checking out
attendanceSchema.pre('save', function(next) {
    if (this.checkOut && this.checkIn) {
        const durationMs = this.checkOut - this.checkIn
        this.duration = Math.round(durationMs / (1000 * 60)) // Convert to minutes
        this.status = 'checked-out'
    }
    next()
})

var attendanceModel = Mongoose.model("attendance", attendanceSchema)
module.exports = attendanceModel
