import mongoose from "mongoose";

export const connectDB = async () => {
    try{
        await mongoose.connect(process.env.MONGO_URI);
        console.log("Connected to MongoDB");
    }catch(error){
        console.log(error.message);
        throw new Error("Error connecting to MongoDB",error);
    }
}
