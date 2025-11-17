const Mongoose=require("mongoose")

const empSchema = Mongoose.Schema(
    {
        name:{
            type:String,
            required:true
        },
        phone:String,
        email:{
            type:String,
            required:true
        },
        password:{
            type:String,
            required:true
        },
        role:{
            type:String,
            enum:['employee','admin'],
            default:'employee'
        },
        workHours:{
            type:Number,
            default:8 // Default 8 hours workday
        },
        workStartTime:{
            type:String,
            default:"09:00" // Default 9 AM start time
        },
        workEndTime:{
            type:String,
            default:"17:00" // Default 5 PM end time
        },
        timezone:{
            type:String,
            default:"UTC" // Default timezone
        }

    }
)
var empModel=Mongoose.model("employe",empSchema)
module.exports=empModel