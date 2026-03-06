import { subscribe } from "diagnostics_channel";
import mongoose from "mongoose";
import { type } from "os";

const userSchema = new mongoose.Schema({
    _id:mongoose.Schema.Types.ObjectId,
    channelName:{
        type:String,
        required:true,
    },
    email:{
        type:String,
        required:true,
        unique:true,
    },
    phone:{
        type:String,
        required:true,
    },
    password:{
        type:String,
        required:true,
    },
    logoUrl:{
        type:String,
        required:true,
    },
    logoId:{
        type:String,
        required:true,
    },
    subscribers:{
        type:Number,
        default:0,
    },
    subscribedChannels:[{
        type:mongoose.Schema.Types.ObjectId
    }]

},{timestamps:true})

const userModel = mongoose.model("user",userSchema);

export default userModel;