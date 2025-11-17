const Express = require("express")
const Mongoose = require("mongoose")
const Cors = require("cors")
const Bcrypt = require("bcrypt")
const Jsonwebtoken = require("jsonwebtoken")
const Cron = require("node-cron")
const EmpModel = require("./models/employe")
const AttendanceModel = require("./models/attendance")
const TaskModel = require("./models/task")
const authenticateToken = require("./middleware/auth")
const requireAdmin = require("./middleware/adminAuth")
const RateLimit = require("express-rate-limit")
const Helmet = require("helmet")
const Morgan = require("morgan")
const { validate, validateQuery, schemas } = require("./middleware/validation")
const { errorHandler, asyncHandler, notFound } = require("./middleware/errorHandler")

let app = Express()
app.use(Express.json())
app.use(Cors({
  origin: ['http://localhost:3000', 'http://127.0.0.1:3000'],
  credentials: true
}))
app.use(Helmet())
app.use(Morgan('combined'))

const limiter = RateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.'
});

app.use(limiter);

Mongoose.connect("mongodb+srv://sree51:dsss22@cluster0.tcibsez.mongodb.net/attendanceDB?appName=Cluster0")

app.post("/signup", validate(schemas.register), asyncHandler(async(req,res)=>{
    let input=req.body
    let hashedPassword = Bcrypt.hashSync(req.body.password,10)
    console.log(hashedPassword)
    req.body.password=hashedPassword
    
    // Set default role if not provided
    if (!req.body.role) {
        req.body.role = 'employee';
    }
    
    let check=await EmpModel.findOne({email:req.body.email})
    
    if(check){
        res.json({"status":"email id already exist"})
    }
    else{
        let result=new EmpModel(input)
        await result.save()
        res.json({"status":"success"})
    }
}))

app.post("/login", validate(schemas.login), asyncHandler(async(req,res)=>{
    const {email, password} = req.body
    
    const user = await EmpModel.findOne({email})
    if(!user){
        return res.json({"status":"error", "message":"User not found"})
    }
    
    const passwordMatch = Bcrypt.compareSync(password, user.password)
    if(!passwordMatch){
        return res.json({"status":"error", "message":"Invalid password"})
    }
    
    const token = Jsonwebtoken.sign(
        {userId: user._id, email: user.email},
        "your_jwt_secret_key",
        {expiresIn: "24h"}
    )
    
    res.json({
        "status":"success",
        "token": token,
        "user": {
            id: user._id,
            name: user.name,
            email: user.email,
            role: user.role
        }
    })
}))

app.get("/profile", authenticateToken, asyncHandler(async(req,res)=>{
    const user = await EmpModel.findById(req.user.userId).select("-password")
    res.json({"status":"success", "user": user})
}))

app.post("/attendance/checkin", authenticateToken, validate(schemas.checkin), asyncHandler(async(req,res)=>{
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)

    // Check if already checked in today
    const existingAttendance = await AttendanceModel.findOne({
        employeeId: req.user.userId,
        date: {
            $gte: today,
            $lt: tomorrow
        }
    })

    if (existingAttendance) {
        return res.json({"status":"error", "message":"Already checked in today"})
    }

    const { location = "Office", notes = "" } = req.body

    const attendance = new AttendanceModel({
        employeeId: req.user.userId,
        date: today,
        checkIn: new Date(),
        checkInLocation: location,
        notes: notes,
        status: 'checked-in'
    })

    await attendance.save()
    res.json({
        "status":"success",
        "message":"Checked in successfully",
        "attendance": attendance
    })
}))

app.post("/attendance/checkout", authenticateToken, validate(schemas.checkout), asyncHandler(async(req,res)=>{
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)

    // Find today's attendance record
    const attendance = await AttendanceModel.findOne({
        employeeId: req.user.userId,
        date: {
            $gte: today,
            $lt: tomorrow
        }
    })

    if (!attendance) {
        return res.json({"status":"error", "message":"No check-in record found for today"})
    }

    if (attendance.checkOut) {
        return res.json({"status":"error", "message":"Already checked out today"})
    }

    const { location = "Office", notes = "" } = req.body

    attendance.checkOut = new Date()
    attendance.checkOutLocation = location
    if (notes) attendance.notes = notes

    await attendance.save()
    
    res.json({
        "status":"success",
        "message":"Checked out successfully",
        "attendance": attendance
    })
}))

app.get("/attendance/history", authenticateToken, validateQuery(schemas.attendanceQuery), asyncHandler(async(req,res)=>{
    const { page = 1, limit = 10, startDate, endDate } = req.query
    const skip = (page - 1) * limit

    let query = { employeeId: req.user.userId }
    
    if (startDate && endDate) {
        query.date = {
            $gte: new Date(startDate),
            $lte: new Date(endDate)
        }
    }

    const attendanceRecords = await AttendanceModel.find(query)
        .sort({ date: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .populate('employeeId', 'name email')

    const total = await AttendanceModel.countDocuments(query)

    res.json({
        "status":"success",
        "attendance": attendanceRecords,
        "pagination": {
            "current": parseInt(page),
            "total": Math.ceil(total / limit),
            "count": total
        }
    })
}))

app.get("/attendance/today", authenticateToken, asyncHandler(async(req,res)=>{
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)

    const attendance = await AttendanceModel.findOne({
        employeeId: req.user.userId,
        date: {
            $gte: today,
            $lt: tomorrow
        }
    })

    res.json({
        "status":"success",
        "attendance": attendance
    })
}))

// Task CRUD endpoints
app.post("/tasks", authenticateToken, validate(schemas.createTask), asyncHandler(async(req,res)=>{
    const { title, description, notes, priority = 'medium', estimatedHours = 0, dueDate } = req.body

    const task = new TaskModel({
        employeeId: req.user.userId,
        title,
        description,
        notes,
        priority,
        estimatedHours,
        dueDate: dueDate ? new Date(dueDate) : undefined
    })

    await task.save()
    res.json({
        "status":"success",
        "message":"Task created successfully",
        "task": task
    })
}))

app.get("/tasks", authenticateToken, asyncHandler(async(req,res)=>{
    const { status, page = 1, limit = 10 } = req.query
    const skip = (page - 1) * limit

    let query = { employeeId: req.user.userId }
    if (status) {
        query.status = status
    }

    const tasks = await TaskModel.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))

    const total = await TaskModel.countDocuments(query)

    res.json({
        "status":"success",
        "tasks": tasks,
        "pagination": {
            "current": parseInt(page),
            "total": Math.ceil(total / limit),
            "count": total
        }
    })
}))

app.get("/tasks/active", authenticateToken, asyncHandler(async(req,res)=>{
    const tasks = await TaskModel.getActiveTasks(req.user.userId)
    res.json({
        "status":"success",
        "tasks": tasks
    })
}))

app.get("/tasks/:id", authenticateToken, asyncHandler(async(req,res)=>{
    const task = await TaskModel.findOne({
        _id: req.params.id,
        employeeId: req.user.userId
    })

    if (!task) {
        return res.json({"status":"error", "message":"Task not found"})
    }

    res.json({
        "status":"success",
        "task": task
    })
}))

app.put("/tasks/:id", authenticateToken, asyncHandler(async(req,res)=>{
    const { title, description, notes, status, priority, estimatedHours, dueDate } = req.body

    const task = await TaskModel.findOneAndUpdate(
        { _id: req.params.id, employeeId: req.user.userId },
        { 
            title, 
            description, 
            notes,
            status, 
            priority, 
            estimatedHours, 
            dueDate: dueDate ? new Date(dueDate) : undefined,
            updatedAt: new Date()
        },
        { new: true }
    )

    if (!task) {
        return res.json({"status":"error", "message":"Task not found"})
    }

    res.json({
        "status":"success",
        "message":"Task updated successfully",
        "task": task
    })
}))

app.delete("/tasks/:id", authenticateToken, asyncHandler(async(req,res)=>{
    const task = await TaskModel.findOneAndDelete({
        _id: req.params.id,
        employeeId: req.user.userId
    })

    if (!task) {
        return res.json({"status":"error", "message":"Task not found"})
    }

    res.json({
        "status":"success",
        "message":"Task deleted successfully"
    })
}))

// Task time tracking endpoints
app.post("/tasks/:id/start", authenticateToken, asyncHandler(async(req,res)=>{
    const task = await TaskModel.findOne({
        _id: req.params.id,
        employeeId: req.user.userId
    })

    if (!task) {
        return res.json({"status":"error", "message":"Task not found"})
    }

    if (task.isTimerRunning) {
        return res.json({"status":"error", "message":"Timer is already running"})
    }

    await task.startTimer()
    res.json({
        "status":"success",
        "message":"Timer started successfully",
        "task": task
    })
}))

app.post("/tasks/:id/stop", authenticateToken, asyncHandler(async(req,res)=>{
    const task = await TaskModel.findOne({
        _id: req.params.id,
        employeeId: req.user.userId
    })

    if (!task) {
        return res.json({"status":"error", "message":"Task not found"})
    }

    if (!task.isTimerRunning) {
        return res.json({"status":"error", "message":"No timer is running"})
    }

    const { notes = "" } = req.body
    await task.stopTimer(notes)
    
    res.json({
        "status":"success",
        "message":"Timer stopped successfully",
        "task": task
    })
}))

app.post("/tasks/:id/pause", authenticateToken, asyncHandler(async(req,res)=>{
    const task = await TaskModel.findOne({
        _id: req.params.id,
        employeeId: req.user.userId
    })

    if (!task) {
        return res.json({"status":"error", "message":"Task not found"})
    }

    if (!task.isTimerRunning) {
        return res.json({"status":"error", "message":"No timer is running"})
    }

    const { notes = "" } = req.body
    await task.pauseTimer(notes)
    
    res.json({
        "status":"success",
        "message":"Timer paused successfully",
        "task": task
    })
}))

app.get("/tasks/running", authenticateToken, asyncHandler(async(req,res)=>{
    const tasks = await TaskModel.getTasksWithRunningTimers(req.user.userId)
    res.json({
        "status":"success",
        "tasks": tasks
    })
}))

// Admin endpoints
app.get("/admin/employees", authenticateToken, asyncHandler(async(req,res)=>{
    const user = await EmpModel.findById(req.user.userId)
    if (user.role !== 'admin') {
        return res.json({"status":"error", "message":"Admin access required"})
    }

    const employees = await EmpModel.find({role: 'employee'}).select("-password")
    res.json({"status":"success", "employees": employees})
}))

app.post("/admin/tasks/assign", authenticateToken, validate(schemas.assignTask), asyncHandler(async(req,res)=>{
    const user = await EmpModel.findById(req.user.userId)
    if (user.role !== 'admin') {
        return res.json({"status":"error", "message":"Admin access required"})
    }

    const { employeeId, title, description, notes, priority = 'medium', estimatedHours = 0, dueDate } = req.body

    const task = new TaskModel({
        employeeId,
        title,
        description,
        notes,
        priority,
        estimatedHours,
        dueDate: dueDate ? new Date(dueDate) : undefined,
        assignedBy: req.user.userId
    })

    await task.save()
    res.json({
        "status":"success",
        "message":"Task assigned successfully",
        "task": task
    })
}))

app.get("/admin/tasks/all", authenticateToken, asyncHandler(async(req,res)=>{
    const user = await EmpModel.findById(req.user.userId)
    if (user.role !== 'admin') {
        return res.json({"status":"error", "message":"Admin access required"})
    }

    const { status, page = 1, limit = 10 } = req.query
    const skip = (page - 1) * limit

    let query = {}
    if (status) {
        query.status = status
    }

    const tasks = await TaskModel.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .populate('employeeId', 'name email')
        .populate('assignedBy', 'name email')

    const total = await TaskModel.countDocuments(query)

    res.json({
        "status":"success",
        "tasks": tasks,
        "pagination": {
            "current": parseInt(page),
            "total": Math.ceil(total / limit),
            "count": total
        }
    })
}))

app.put("/admin/tasks/:taskId/status", authenticateToken, validate(schemas.updateTaskStatus), asyncHandler(async(req,res)=>{
    const user = await EmpModel.findById(req.user.userId)
    if (user.role !== 'admin') {
        return res.json({"status":"error", "message":"Admin access required"})
    }

    const { status } = req.body
    const taskId = req.params.taskId

    const task = await TaskModel.findByIdAndUpdate(
        taskId,
        { status, updatedAt: new Date() },
        { new: true }
    ).populate('employeeId', 'name email')

    if (!task) {
        return res.json({"status":"error", "message":"Task not found"})
    }

    res.json({
        "status":"success",
        "message":"Task status updated successfully",
        "task": task
    })
}))

app.get("/admin/attendance/all", authenticateToken, validateQuery(schemas.attendanceQuery), asyncHandler(async(req,res)=>{
    const user = await EmpModel.findById(req.user.userId)
    if (user.role !== 'admin') {
        return res.json({"status":"error", "message":"Admin access required"})
    }

    const { page = 1, limit = 10, startDate, endDate } = req.query
    const skip = (page - 1) * limit

    let query = {}
    
    if (startDate && endDate) {
        query.date = {
            $gte: new Date(startDate),
            $lte: new Date(endDate)
        }
    }

    const attendanceRecords = await AttendanceModel.find(query)
        .sort({ date: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .populate('employeeId', 'name email')

    const total = await AttendanceModel.countDocuments(query)

    res.json({
        "status":"success",
        "attendance": attendanceRecords,
        "pagination": {
            "current": parseInt(page),
            "total": Math.ceil(total / limit),
            "count": total
        }
    })
}))

app.get("/admin/productivity/all", authenticateToken, asyncHandler(async(req,res)=>{
    const user = await EmpModel.findById(req.user.userId)
    if (user.role !== 'admin') {
        return res.json({"status":"error", "message":"Admin access required"})
    }

    const { date } = req.query
    const targetDate = date ? new Date(date) : new Date()
    targetDate.setHours(0, 0, 0, 0)
    const nextDay = new Date(targetDate)
    nextDay.setDate(nextDay.getDate() + 1)

    // Get all employees
    const employees = await EmpModel.find({role: 'employee'}).select("-password")
    
    const summaries = []

    for (const employee of employees) {
        // Get attendance for the day
        const attendance = await AttendanceModel.findOne({
            employeeId: employee._id,
            date: {
                $gte: targetDate,
                $lt: nextDay
            }
        })

        // Get tasks for the day
        const tasks = await TaskModel.find({
            employeeId: employee._id,
            createdAt: {
                $gte: targetDate,
                $lt: nextDay
            }
        })

        // Calculate metrics
        let totalWorkTime = 0
        if (attendance && attendance.checkIn && attendance.checkOut) {
            totalWorkTime = Math.floor((attendance.checkOut - attendance.checkIn) / (1000 * 60))
        }

        const completedTasks = tasks.filter(task => task.status === 'completed')
        const totalTaskTime = completedTasks.reduce((sum, task) => sum + (task.actualHours * 60), 0)

        const formatTime = (minutes) => {
            const hours = Math.floor(minutes / 60)
            const mins = minutes % 60
            return `${hours} hrs ${mins} mins`
        }

        summaries.push({
            "employee": {
                "id": employee._id,
                "name": employee.name,
                "email": employee.email
            },
            "date": targetDate.toISOString().split('T')[0],
            "totalWorkTime": formatTime(totalWorkTime),
            "totalWorkTimeMinutes": totalWorkTime,
            "tasksCompleted": completedTasks.length,
            "totalTasks": tasks.length,
            "totalTaskTime": formatTime(totalTaskTime),
            "attendanceStatus": attendance ? attendance.status : 'not-checked-in',
            "lastActiveTask": tasks.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))[0] ? {
                "title": tasks.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))[0].title,
                "status": tasks.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))[0].status
            } : null
        })
    }

    // Sort by total work time descending
    summaries.sort((a, b) => b.totalWorkTimeMinutes - a.totalWorkTimeMinutes)

    res.json({
        "status": "success",
        "date": targetDate.toISOString().split('T')[0],
        "summaries": summaries,
        "totalEmployees": employees.length,
        "activeEmployees": summaries.filter(s => s.attendanceStatus !== 'not-checked-in').length
    })
}))

app.get("/productivity/today", authenticateToken, asyncHandler(async(req,res)=>{
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)

    // Get today's attendance
    const attendance = await AttendanceModel.findOne({
        employeeId: req.user.userId,
        date: {
            $gte: today,
            $lt: tomorrow
        }
    })

    // Get today's tasks
    const tasks = await TaskModel.find({
        employeeId: req.user.userId,
        createdAt: {
            $gte: today,
            $lt: tomorrow
        }
    }).sort({ createdAt: -1 })

    // Calculate total work time from attendance
    let totalWorkTime = 0
    if (attendance && attendance.checkIn && attendance.checkOut) {
        totalWorkTime = Math.floor((attendance.checkOut - attendance.checkIn) / (1000 * 60)) // in minutes
    }

    // Calculate total time from completed tasks
    const completedTasks = tasks.filter(task => task.status === 'completed')
    const totalTaskTime = completedTasks.reduce((sum, task) => sum + (task.actualHours * 60), 0) // in minutes

    // Get last active task
    const lastActiveTask = tasks.find(task => task.status === 'in-progress') || 
                           tasks.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))[0]

    // Format work time
    const formatTime = (minutes) => {
        const hours = Math.floor(minutes / 60)
        const mins = minutes % 60
        return `${hours} hrs ${mins} mins`
    }

    res.json({
        "status": "success",
        "summary": {
            "date": today.toISOString().split('T')[0],
            "totalWorkTime": formatTime(totalWorkTime),
            "totalWorkTimeMinutes": totalWorkTime,
            "tasksCompleted": completedTasks.length,
            "totalTasks": tasks.length,
            "totalTaskTime": formatTime(totalTaskTime),
            "lastActiveTask": lastActiveTask ? {
                "title": lastActiveTask.title,
                "status": lastActiveTask.status,
                "updatedAt": lastActiveTask.updatedAt
            } : null,
            "attendance": attendance ? {
                "checkIn": attendance.checkIn,
                "checkOut": attendance.checkOut,
                "status": attendance.status,
                "location": attendance.checkInLocation
            } : null
        }
    })
}))

app.post("/admin/attendance/auto-checkout", authenticateToken, asyncHandler(async(req,res)=>{
    const user = await EmpModel.findById(req.user.userId)
    if (user.role !== 'admin') {
        return res.json({"status":"error", "message":"Admin access required"})
    }

    await performAutoCheckout()
    
    res.json({
        "status":"success",
        "message":"Automatic checkout process completed"
    })
}))

// Automatic checkout function
const performAutoCheckout = async () => {
    try {
        console.log("Running automatic checkout job...");
        
        const today = new Date()
        today.setHours(0, 0, 0, 0)
        const tomorrow = new Date(today)
        tomorrow.setDate(tomorrow.getDate() + 1)

        // Find all employees who are checked in but not checked out today
        const activeAttendances = await AttendanceModel.find({
            date: {
                $gte: today,
                $lt: tomorrow
            },
            checkOut: { $exists: false },
            status: 'checked-in'
        }).populate('employeeId')

        if (activeAttendances.length === 0) {
            console.log("No active check-ins found for auto checkout")
            return
        }

        const currentTime = new Date()
        
        for (const attendance of activeAttendances) {
            const employee = attendance.employeeId
            
            // Parse employee's work end time
            const [endHour, endMinute] = employee.workEndTime.split(':').map(Number)
            const workEndTime = new Date()
            workEndTime.setHours(endHour, endMinute, 0, 0)
            
            // Check if current time is past work end time
            if (currentTime >= workEndTime) {
                attendance.checkOut = workEndTime
                attendance.checkOutLocation = "Auto Checkout"
                attendance.notes = (attendance.notes || '') + " [Auto checkout at end of workday]"
                attendance.status = 'checked-out'
                
                await attendance.save()
                
                console.log(`Auto checkout completed for employee: ${employee.name} (${employee.email})`)
            }
        }
        
        console.log(`Auto checkout processed ${activeAttendances.length} records`)
    } catch (error) {
        console.error("Error in automatic checkout:", error)
    }
}

// Schedule automatic checkout job - runs every minute
Cron.schedule('* * * * *', async () => {
    await performAutoCheckout()
})

// Schedule job to run at 5:01 PM every weekday
Cron.schedule('1 17 * * 1-5', async () => {
    console.log("Running scheduled auto checkout at 5:01 PM...");
    await performAutoCheckout()
})

// Temporary admin creation route (remove after use)
app.post("/create-admin", asyncHandler(async(req,res)=>{
    const { email, password, name } = req.body
    
    // Check if user already exists
    let check = await EmpModel.findOne({email})
    if(check){
        return res.json({"status":"error", "message":"Email already exists"})
    }
    
    let hashedPassword = Bcrypt.hashSync(password, 10)
    
    const adminUser = new EmpModel({
        name,
        email,
        password: hashedPassword,
        role: 'admin'
    })
    
    await adminUser.save()
    res.json({"status":"success", "message":"Admin user created successfully"})
}))

// Admin routes
app.get("/api/admin/employees", requireAdmin, asyncHandler(async(req,res) => {
    const employees = await EmpModel.find().select("-password")
    res.json({"status":"success", "employees": employees})
}))

app.get("/api/admin/tasks", requireAdmin, asyncHandler(async(req,res) => {
    const tasks = await TaskModel.find().populate('employeeId', 'name email')
    res.json({"status":"success", "tasks": tasks})
}))

app.post("/api/admin/assign-task", requireAdmin, asyncHandler(async(req,res) => {
    const { employeeId, taskTitle, taskDescription, priority } = req.body
    
    // Validate required fields
    if (!employeeId || !taskTitle) {
        return res.json({
            "success": false,
            "message": "Employee ID and task title are required"
        })
    }
    
    // Check if employee exists
    const employee = await EmpModel.findById(employeeId)
    if (!employee) {
        return res.json({
            "success": false,
            "message": "Employee not found"
        })
    }
    
    // Create new task
    const task = new TaskModel({
        employeeId,
        title: taskTitle,
        description: taskDescription || '',
        priority: priority || 'medium',
        status: 'pending'
    })
    
    await task.save()
    
    res.json({
        "success": true,
        "message": "Task assigned successfully"
    })
}))

app.delete("/api/admin/tasks/:taskId", requireAdmin, asyncHandler(async(req,res) => {
    const { taskId } = req.params
    
    // Check if task exists
    const task = await TaskModel.findById(taskId)
    if (!task) {
        return res.json({
            "status": "error",
            "message": "Task not found"
        })
    }
    
    await TaskModel.findByIdAndDelete(taskId)
    
    res.json({
        "status": "success",
        "message": "Task deleted successfully"
    })
}))

// Error handling middleware
app.use(notFound)
app.use(errorHandler)

app.listen(3030,()=>{
    console.log("Server started with automatic checkout scheduling");
})