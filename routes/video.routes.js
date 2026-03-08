import express from "express";
import mongoose from "mongoose";

import User from "../models/user.model.js";
import Video from "../models/video.model.js";
import cloudinary from "../config/cloudinary.js";
import { checkAuth } from "../middleware/auth.middleware.js";
import { error } from "node:console";

const router = express.Router();

//upload video
router.post("/upload",checkAuth,async(req,res) => {
    try{
        const {title , description , category , tags } = req.body;
        if(!req.files || !req.files.video || !req.files.thumbnail){
            return res.status(500).json({
                error:"Video and Thumbnail are required",
                message:error.message
            })
        }

        const videoUpload = await cloudinary.uploader.upload(req.files.video.tempFilePath,{
            resource_type:"video",
            folder:"videos"
        })

        const thumbnailUpload = await cloudinary.uploader.upload(req.files.thumbnail.tempFilePath,{
            folder:"thumbnail"
        })

        const newVideo = new Video({
            _id: new mongoose.Types.ObjectId(),
            title,
            description,
            user_id:req.user._id,
            videoUrl:videoUpload.public_id,
            thumbnailUrl:thumbnailUpload.secure_url,
            thumbnailId: thumbnailUpload.public_id,
            category,
            tags: tags ? tags.split(",") : [],
        })
        await newVideo.save();

        res.status(201).json({
            message:"youtube uploaded successfully",
            video:newVideo
        })

    }catch(error){
        console.log(error);
        res.status(500).json({
            error:"Something went wrong",
            message:error.message
        })
    }
})

// Update video (no video change , only metadata & thumbnail change)

router.put("update/:id",checkAuth,async(req,res)=>{
    try{
        const {title,description,category,tags} = req.body;
        const videoId = req.params.id

        //find video by id
        let video = await Video.findById(videoId);
        if (!video){
            return res.status(404).json({
                error:"videos not found"
            })
        }
        // If new thumbnail provided , delete  old one & upload new
        if (video.user_id.toString() !== req.user._id.toString()){
            return res.status(403).json({
                error:"Unauthorized"
            })
        }
        if(req.files && req.files.thumbnail){
            await cloudinary.uploader.destroy(video.thumbnailId)

            const thumbnailUpload = await cloudinary.uploader.upload(req.files.thumbnail.tempFilePath,{
                folder:"thumbnail"
            })

            video.thumbnailUrl = thumbnailUpload.secure_url;
            video.thumbnailId = thumbnailUpload.public_id
        }
        // Update fields
        video.title = title || video.title;
        video.description = description || video.description;
        video.category = category || video.category;
        video.tags = tags ? tags.split(",") : video.tags;

        await video.save();
        res.status(200).json({
            message:"Video updated successfully",video
        })
    }catch(error){
        console.log(error)
        return res.status(500).json({
            error:"something went wrong",
            message: error.message
        })

    }
});

// Delete video
router.delete("/delete/:id",checkAuth,async(req,res)=>{
    try{
        const videoId = req.params.id;

        let video = await video.findById(`video${videoId}`);
        if (!video){
            return res.status(404).json({
                error:"video not found"
            })
        
        if (video.user_id.toString() !== req.user._id.toString()){
            return res.status(403).json({
                error:"unauthorized"
            })
        }
        // Delete from cloudinary
        await cloudinary.uploader.destroy(video.videoId,{resource_type:"video"});
        await cloudinary.uploader.destroy(video.thumbnailId);

        await Video.findByIdAndDelete(videoId);

        res.status(200).json({
            message:"video deleted successfuly"
        });
        }
    }catch(error){
        console.error("Delete Error:",error)
        res.status(500).json({
            message:"Something went wrong"
        });
    }
})

//Get All Videos
router.get("/all",async(req,res)=>{
    try{
        const videos = await video.find().sort({createdAt:-1});
        res.status(200).json(videos);
    }catch(error){
        console.error("Fetch Error:",error);
        res.status(500).json({
            message:"Something went wrong"
        })
    }
});

//Get own videos
router.get("/my-videos",checkAuth,async(req,res)=>{
    try{
        const videos = await video.find({
            user_id:req._construct.user._id
        }).sort({createdAt:-1});
    }catch(error){
        console.log("Fetch Error",error);
        res.status(500).json({
            message:"something went wrong"
        });
    }
})

//Get video by ID
router.get("/:id",checkAuth,async(req,res) => {
    try {
        const videoId = req.params.id;
        const userId = req.user._id;
    
    //Use findByAndUpdate to add the user ID to the viewedBy array if not already present
    const video = await Video.findByIdAndUpdate(
        videoId,{
            $addToSet: {viewedBy:userId}, // Add user ID to viewedBy array , avoiding duplicates
        },
        {new : true} //Return the updated video document
    );

    if(!video){
        return res.status(404).json({
            error:"video not found"
        });
    }
    res.status(200).json(video);
    }catch(error){
        console.error("Fetch Error:",error);
        res.status(500).json({message:"Something went wrong"})
    }
});

//Get videos by category
router.get("/category/:category",async (req,res)=>{
    try{
        const video = await Video.find({category:req.params.category}).sort({createdAt: - 1});
        res.status(200).json(videos);
    }catch(error){
        console.error("Fetch error",error)
        res.status(500).json({
            message:"Something went wrong"
        })
    }
})

//like video
router.post("/like",checkAuth,async(req,res)=>{
    try{
        const {videoId} = req.body;

        await video.findByIdAndUpdate(videoId,{
            $addToSet:{likedBy:req.user._id},
            $pull:{dislikedBy:req.user._id}, // Remove from dislikes if previously disliked
        });
        res.status(200).json({error:"Something went wrong"})
    }catch(error){
        console.error("Like error:",error)
        res.status(500).json({error:"something went wrong"})
    }
});

// Unlike video
router.post("/dislike",checkAuth,async(req,res)=>{
    try{
        const {videoId} = req.body;
        
        await Video.findByIdAndUpdate(videoId,{
            $addToSet:{dislikedBy:req.user._id},
            $pull:{likedBy:req.user._id}, //remove from likes if previously liked
        })
        res.status(200).json({
            message:"Dislikes the video"
        })
    }catch(error){
        console.error("Dislike error:",error);
        res.status(500).json({error:"Something went wrong"})
    }
})

export default router;
