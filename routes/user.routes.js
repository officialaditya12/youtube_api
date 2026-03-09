import express from "express";
import bcrypt from "bcrypt";
import mongoose from "mongoose";
import User from "../models/user.model.js";
import cloudinary from "../config/cloudinary.js";
import jwt from "jsonwebtoken";
import { checkAuth } from "../middleware/auth.middleware.js";

const router = express.Router();


router.post("/signup",async(req,res)=>{
    try{

        const { email, password, channelName, phone } = req.body;

        //Validation
        if(!email || !password || !channelName || !phone){
            return res.status(400).json({
                error:"All fields are required"
            });
        }

        //Password length validation
        if(password.length < 6){
            return res.status(400).json({
                error:"Password must be at least 6 characters"
            });
        }

        //Check if image exists
        if(!req.files || !req.files.logoUrl){
            return res.status(400).json({
                error:"Logo image is required"
            });
        }

        const hashedPassword = await bcrypt.hash(password , 10);
        console.log(hashedPassword)

        const uploadImage = await cloudinary.uploader.upload(
            req.files.logoUrl.tempFilePath
        );

        const newUser = new User({
            _id:new mongoose.Types.ObjectId(),
            email,
            password:hashedPassword,
            channelName,
            phone,
            logoUrl:uploadImage.secure_url,
            logoId:uploadImage.public_id,
        })

        let user = await newUser.save();

        res.status(201).json({
            user
        })

    }catch(error){
        console.log(error)
        res.status(500).json({
            error:"something went wrong",
            message:error.message
        })
    }
});

router.post("/login",async(req,res)=>{
    try{
        const existingUser = await User.findOne({email:req.body.email});

        if(!existingUser){
            return res.status(404).json({
                message:"User not found"
            })
        }


        const isValid = await bcrypt.compare(
            req.body.password,
            existingUser.password
        )

        if(!isValid){
            return res.status(500).json({
                message:"Invalid credentials"
            })
        }

        const token = jwt.sign({
            _id:existingUser._id,
            channelName:existingUser.channelName,
            email:existingUser.email,
            phone:existingUser.phone,
            logoId:existingUser.logoId,

        },process.env.JWT_TOKEN,{expiresIn:"10h"})

        res.status(200).json({
            _id:existingUser._id,
            channelName:existingUser.channelName,
            email:existingUser.email,
            phone:existingUser.phone,
            logoId:existingUser.logoId,
            logoUrl:existingUser.logoUrl,
            token:token,
            subscribes:existingUser.subscribers,
            subscribedChannels:existingUser.subscribedChannels
        })

    }catch(error){
        console.log(error)
        res.status(500).json({
            error:"something went wrong",
            message:error.message
        })
    }
})

router.post('/update-profile',checkAuth,async(req,res)=>{
    try{
        const {channelName,phone} = req.body;
        let updateData = {channelName,phone}

        if (req.files && req.files.logo){
            const uploadedImage = await cloudinary.uploader.upload(req.files.logo.tempFilePath);
            updateData.logoUrl = uploadedImage.secure_url;
            updateData.logoId = uploadedImage.public_id
        }

        const updatedUser = await User.findByIdAndUpdate(req.user._id, updateData , {new:true})
        res.status(200).json({
            message:"profile updated successfully",updatedUser
        })
    }catch(error){
        console.error(error)
        res.status(500).json({
            error:"something went wrong",
            message:error.message
        })
    }
})

router.post("/subscribe",checkAuth,async(req,res)=>{
    try{
        const {channelId} = req.body; //*userId = currentUser , channelId = user to subscribe (channel)
        if(req.user._id === channelId){
            return res.status(400).json({error:"You cannot subscribe to yourself"})
        }
        
        const currentUser = await User.findByIdAndUpdate(req.user._id,{
            $addToSet:{subscribedChannels:channelId}
        })

        const subscribedUser = await User.findByIdAndUpdate(channelId,{
            $inc:{subscribers:1}
        })

        res.status(200).json({
            message:"subscribed successfully",
            currentUser,
            subscribedUser
        })
    }catch(error){
        console.error(error)
        res.status(500).json({
            error: "something went wrong",
            message:error.message
        })
    }
})
export default router;
