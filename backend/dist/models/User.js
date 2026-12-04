// ------------------------------------------------------------
// backend/models/User.ts
// A "model" describes what a User looks like in the database.
// Mongoose will create a collection called "users" in MongoDB.
// ------------------------------------------------------------
import mongoose, { Schema } from "mongoose";
// 2. A Mongoose schema: the rules for a user in the database
//    <IUser> links the two, so TypeScript knows what fields a user has
const userSchema = new Schema({
    name: {
        type: String,
        required: true,
        trim: true,
    },
    email: {
        type: String,
        required: true,
        unique: true, // two users cannot have the same email
        lowercase: true, // "Ravi@Mail.com" is saved as "ravi@mail.com"
        trim: true,
    },
    dept: {
        type: String,
        required: true,
        trim: true,
        uppercase: true,
    },
    role: {
        type: String,
        enum: ["student", "reviewer"],
        default: "student",
        required: true,
    },
    password: {
        type: String,
        required: true,
        // NOTE: we never save the real password.
        // We save a "hash" (scrambled version) made by Bun.password.
    },
}, {
    timestamps: true, // automatically adds createdAt and updatedAt
});
// 3. The model: what we use to find, create and update users
const User = mongoose.model("User", userSchema);
export default User;
