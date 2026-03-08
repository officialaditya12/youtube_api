import express from "express";
import mongoose from "mongoose";
import Comment from "../models/comment.model.js";
import { checkAuth } from "../middleware/auth.middleware.js";

const router = express.Router();

router.post("/new",checkAuth,async(req,res)=>{
    try{
        const {video_Id,commentText} = req.body;

        if(!video_Id || !commentText){
            return res.status(400).json({error:"Video ID and Comment Text are required"})
        }

        const newComment = new Comment({
            _id:new mongoose.Types.ObjectId(),
            video_Id,
            commentText,
            user_id:req.user._id
        })

        await newComment.save();

        res.status(201).json({
            message:"Comment Added Successfully",
            comment:newComment
        })
    }catch(error){
        console.error(error)
        res.status(500).json({
            error:"something went wrong",
            message:error.message
        })
    }
})

export default router