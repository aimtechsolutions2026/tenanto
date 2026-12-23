import mongoose, { Schema, Document as MongooseDocument } from 'mongoose';
import bcrypt from 'bcryptjs';

export interface IUser extends MongooseDocument {
  name: string;
  email?: string;
  mobile?: string;
  password: string;
  role: 'landlord' | 'tenant';
  avatar?: string;
  landlordId?: mongoose.Types.ObjectId; // For tenant, references their landlord
  isActive: boolean;
  isVerified: boolean;
  lastLogin?: Date;
  preferences: {
    language: string;
    timezone: string;
    dateFormat: string;
    currency: string;
    emailNotifications: boolean;
    pushNotifications: boolean;
    rentReminders: boolean;
    maintenanceAlerts: boolean;
    documentUpdates: boolean;
    marketingEmails: boolean;
    twoFactorEnabled: boolean;
    sessionTimeout: number;
    loginAlerts: boolean;
    theme: 'light' | 'dark' | 'system';
    compactMode: boolean;
    animations: boolean;
  };
  comparePassword(candidatePassword: string): Promise<boolean>;
  toJSON(): any;
}

const userSchema = new Schema<IUser>({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    minlength: [2, 'Name must be at least 2 characters'],
    maxlength: [50, 'Name cannot exceed 50 characters'],
  },
  email: {
    type: String,
    trim: true,
    lowercase: true,
    match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'],
    sparse: true, // Allow multiple nulls but unique non-null values
  },
  mobile: {
    type: String,
    trim: true,
    match: [/^[\d\s\-\+\(\)]{10,15}$/, 'Please enter a valid mobile number'],
    sparse: true,
  },
  landlordId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [8, 'Password must be at least 8 characters'],
    select: false, // Don't include password in queries by default
  },
  role: {
    type: String,
    enum: ['landlord', 'tenant'],
    required: [true, 'Role is required'],
  },
  avatar: {
    type: String,
    default: null,
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  isVerified: {
    type: Boolean,
    default: false,
  },
  lastLogin: {
    type: Date,
  },
  preferences: {
    language: { type: String, default: 'en' },
    timezone: { type: String, default: 'Asia/Kolkata' },
    dateFormat: { type: String, default: 'DD/MM/YYYY' },
    currency: { type: String, default: 'INR' },
    emailNotifications: { type: Boolean, default: true },
    pushNotifications: { type: Boolean, default: true },
    rentReminders: { type: Boolean, default: true },
    maintenanceAlerts: { type: Boolean, default: true },
    documentUpdates: { type: Boolean, default: true },
    marketingEmails: { type: Boolean, default: false },
    twoFactorEnabled: { type: Boolean, default: false },
    sessionTimeout: { type: Number, default: 30 },
    loginAlerts: { type: Boolean, default: true },
    theme: { type: String, enum: ['light', 'dark', 'system'], default: 'system' },
    compactMode: { type: Boolean, default: false },
    animations: { type: Boolean, default: true },
  },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

// Indexes
userSchema.index({ email: 1 });
userSchema.index({ mobile: 1 });
userSchema.index({ role: 1 });
userSchema.index({ landlordId: 1 });
userSchema.index({ 'preferences.theme': 1 });

// Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// Compare password method
userSchema.methods.comparePassword = async function (candidatePassword: string): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.password);
};

// Transform output
userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

export const User = mongoose.model<IUser>('User', userSchema);