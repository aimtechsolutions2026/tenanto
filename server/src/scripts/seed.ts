import dotenv from 'dotenv';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { User, Property, Unit, Tenancy, RentRecord } from '../models/index.js';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/tenanto';

// Connect to database
const connectDB = async () => {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('MongoDB Connected');
  } catch (error) {
    console.error('Database connection error:', error);
    process.exit(1);
  }
};

// Seed data
const seedDatabase = async () => {
  try {
    // Clear existing data
    await User.deleteMany({});
    await Property.deleteMany({});
    await Unit.deleteMany({});
    await Tenancy.deleteMany({});
    await RentRecord.deleteMany({});

    // Create landlord
    const landlordPassword = await bcrypt.hash('landlord123', 12);
    const landlord = await User.create({
      name: 'John Smith',
      email: 'john@example.com',
      mobile: '9999999999',
      password: landlordPassword,
      role: 'landlord',
    });

    // Create tenants
    const tenant1Password = await bcrypt.hash('tenant123', 12);
    const tenant2Password = await bcrypt.hash('tenant123', 12);

    const tenant1 = await User.create({
      name: 'Alice Johnson',
      email: 'alice@example.com',
      mobile: '8888888888',
      password: tenant1Password,
      role: 'tenant',
      landlordId: landlord._id,
    });

    const tenant2 = await User.create({
      name: 'Bob Williams',
      email: 'bob@example.com',
      mobile: '7777777777',
      password: tenant2Password,
      role: 'tenant',
      landlordId: landlord._id,
    });

    // Create properties
    const property1 = await Property.create({
      name: 'Sunset Apartments',
      propertyType: 'apartment',
      address: '123 Sunset Blvd',
      city: 'Los Angeles',
      state: 'CA',
      postalCode: '90001',
      country: 'USA',
      description: 'Modern apartment complex with amenities',
      amenities: ['gym', 'pool', 'parking', 'security'],
      landlordId: landlord._id,
    });

    const property2 = await Property.create({
      name: 'Riverside House',
      propertyType: 'house',
      address: '456 River Road',
      city: 'Los Angeles',
      state: 'CA',
      postalCode: '90002',
      country: 'USA',
      description: 'Beautiful single-family home',
      amenities: ['garden', 'garage', 'garden', 'deck'],
      landlordId: landlord._id,
    });

    // Create units
    const unit1 = await Unit.create({
      propertyId: property1._id,
      unitNumber: 'A-101',
      type: '2bhk',
      floor: 1,
      area: 800,
      bedrooms: 2,
      bathrooms: 2,
      furnishingStatus: 'unfurnished',
      monthlyRent: 2500,
      depositAmount: 5000,
      amenities: [],
      images: [],
      status: 'vacant',
      landlordId: landlord._id,
      isActive: true,
    });

    const unit2 = await Unit.create({
      propertyId: property1._id,
      unitNumber: 'A-102',
      type: '1bhk',
      floor: 1,
      area: 600,
      bedrooms: 1,
      bathrooms: 1,
      furnishingStatus: 'unfurnished',
      monthlyRent: 1800,
      depositAmount: 3600,
      amenities: [],
      images: [],
      status: 'vacant',
      landlordId: landlord._id,
      isActive: true,
    });

    const unit3 = await Unit.create({
      propertyId: property2._id,
      unitNumber: 'B-1',
      type: '3bhk',
      floor: 0,
      area: 1500,
      bedrooms: 3,
      bathrooms: 2,
      furnishingStatus: 'unfurnished',
      monthlyRent: 4000,
      depositAmount: 8000,
      amenities: [],
      images: [],
      status: 'vacant',
      landlordId: landlord._id,
      isActive: true,
    });

    // Create tenancies
    const tenancy1 = await Tenancy.create({
      propertyId: property1._id,
      unitId: unit1._id,
      tenantId: tenant1._id,
      landlordId: landlord._id,
      startDate: new Date('2024-01-01'),
      endDate: new Date('2025-01-01'),
      monthlyRent: 2500,
      depositAmount: 5000,
      depositPaid: true,
      paymentDay: 5,
      status: 'active',
    });

    const tenancy2 = await Tenancy.create({
      propertyId: property2._id,
      unitId: unit3._id,
      tenantId: tenant2._id,
      landlordId: landlord._id,
      startDate: new Date('2024-06-01'),
      endDate: new Date('2025-06-01'),
      monthlyRent: 4000,
      depositAmount: 8000,
      depositPaid: true,
      paymentDay: 15,
      status: 'active',
    });

    // Create rent records
    const now = new Date();
    const rentRecords: any[] = [];
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

    // Alice's rent records
    for (let i = 0; i < 12; i++) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 5);
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      const status = date > now ? 'pending' : date < thirtyDaysAgo ? 'overdue' : 'paid';
      const paidAmount = status === 'paid' ? 2500 : status === 'overdue' ? 0 : 2500;
      const period = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

      rentRecords.push({
        propertyId: property1._id,
        unitId: unit1._id,
        tenantId: tenant1._id,
        landlordId: landlord._id,
        tenancyId: tenancy1._id,
        period,
        amount: 2500,
        paidAmount,
        dueDate: new Date(date.getFullYear(), date.getMonth(), 5),
        paidDate: status === 'paid' ? new Date(date.getFullYear(), date.getMonth(), 3) : undefined,
        status,
        paymentMethod: status === 'paid' ? 'bank_transfer' : undefined,
        transactionId: status === 'paid' ? `txn_${Date.now()}-${i}` : undefined,
      });
    }

    // Bob's rent records
    for (let i = 0; i < 12; i++) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 15);
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      const status = date > now ? 'pending' : date < thirtyDaysAgo ? 'overdue' : 'paid';
      const period = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

      rentRecords.push({
        propertyId: property2._id,
        unitId: unit3._id,
        tenantId: tenant2._id,
        landlordId: landlord._id,
        tenancyId: tenancy2._id,
        period,
        amount: 4000,
        paidAmount: status === 'paid' ? 4000 : 0,
        dueDate: new Date(date.getFullYear(), date.getMonth(), 15),
        paidDate: status === 'paid' ? new Date(date.getFullYear(), date.getMonth(), 13) : undefined,
        status,
        paymentMethod: status === 'paid' ? 'neft' : undefined,
        transactionId: status === 'paid' ? `txn_${Date.now()}-${i}` : undefined,
      });
    }

    await RentRecord.insertMany(rentRecords);

    console.log('Database seeded successfully!');
    console.log('\nTest Users:');
    console.log('Landlord: john@example.com / landlord123');
    console.log('Tenant 1: alice@example.com / tenant123');
    console.log('Tenant 2: bob@example.com / tenant123');

    process.exit(0);
  } catch (error) {
    console.error('Seeding error:', error);
    process.exit(1);
  }
};

// Run seed
connectDB().then(() => seedDatabase());