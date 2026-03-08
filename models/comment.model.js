import mongoose, { mongo } from "mongoose";
import { type } from "node:os";

const commentSchema = new mongoose.Schema({
    _id:mongoose.Schema.Types.ObjectId,
    video_id:{type:mongoose.Schema.Types.ObjectId , ref:"video",required:true},
    commentText: {type:String,required:true},
    user_id:{type:mongoose.Schema.Types.ObjectId, ref:"user",required:true},
},{timestamps:true})

const Comment = mongoose.model("comment",commentSchema);

export default Comment;