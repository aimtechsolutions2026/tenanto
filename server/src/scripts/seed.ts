import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { User, Property, Unit, Tenancy, RentRecord, Document as DocumentModel } from '../models/index.js';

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
    await DocumentModel.deleteMany({});

    // Create landlord (password is hashed by User pre-save hook)
    const landlord = await User.create({
      name: 'John Smith',
      email: 'john@example.com',
      mobile: '9999999999',
      password: 'landlord123',
      role: 'landlord',
    });

    // Create tenants
    const tenant1 = await User.create({
      name: 'Alice Johnson',
      email: 'alice@example.com',
      mobile: '8888888888',
      password: 'tenant123',
      role: 'tenant',
      landlordId: landlord._id,
    });

    const tenant2 = await User.create({
      name: 'Bob Williams',
      email: 'bob@example.com',
      mobile: '7777777777',
      password: 'tenant123',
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
      status: 'occupied',
      currentTenantId: tenant1._id,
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
      status: 'occupied',
      currentTenantId: tenant2._id,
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

    // Alice's rent records (current month paid, next month pending, older months mix of paid/overdue)
    for (let i = -1; i < 6; i++) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 5);
      const status = i === -1 ? 'pending' : i === 0 ? 'paid' : i === 2 ? 'overdue' : 'paid';
      const paidAmount = status === 'paid' ? 2500 : 0;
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
        transactionId: status === 'paid' ? `txn_a_${Date.now()}-${i + 2}` : undefined,
        notes: status === 'overdue' ? 'Reminder sent to tenant' : status === 'paid' ? 'Received on time' : 'Upcoming monthly rent',
      });
    }

    // Bob's rent records (current month pending, next month pending, older months mix of paid/overdue)
    for (let i = -1; i < 6; i++) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 15);
      const status = i === -1 ? 'pending' : i === 0 ? 'pending' : i === 1 ? 'overdue' : 'paid';
      const paidAmount = status === 'paid' ? 4000 : 0;
      const period = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

      rentRecords.push({
        propertyId: property2._id,
        unitId: unit3._id,
        tenantId: tenant2._id,
        landlordId: landlord._id,
        tenancyId: tenancy2._id,
        period,
        amount: 4000,
        paidAmount,
        dueDate: new Date(date.getFullYear(), date.getMonth(), 15),
        paidDate: status === 'paid' ? new Date(date.getFullYear(), date.getMonth(), 13) : undefined,
        status,
        paymentMethod: status === 'paid' ? 'neft' : undefined,
        transactionId: status === 'paid' ? `txn_b_${Date.now()}-${i + 2}` : undefined,
        notes: status === 'overdue' ? 'Payment delayed' : status === 'paid' ? 'Paid via NEFT' : 'Due this month',
      });
    }

    await RentRecord.insertMany(rentRecords);

    // Create demo documents for landlord and tenants
    await DocumentModel.insertMany([
      {
        name: 'Sunset Apartments Lease Agreement - Unit A-101.pdf',
        category: 'lease',
        description: 'Signed 12-month residential lease agreement with Alice Johnson',
        fileUrl: 'https://example.com/docs/sunset-a101-lease.pdf',
        fileSize: 245760,
        mimeType: 'application/pdf',
        propertyId: property1._id,
        unitId: unit1._id,
        tenancyId: tenancy1._id,
        uploadedBy: landlord._id,
        visibleTo: ['landlord', 'tenant'],
        tags: ['lease', 'signed', 'a-101'],
      },
      {
        name: 'Rent Receipt - Unit A-101 (Current Month).pdf',
        category: 'receipt',
        description: 'Monthly rent payment receipt for Alice Johnson',
        fileUrl: 'https://example.com/docs/sunset-a101-receipt.pdf',
        fileSize: 98304,
        mimeType: 'application/pdf',
        propertyId: property1._id,
        unitId: unit1._id,
        tenancyId: tenancy1._id,
        uploadedBy: landlord._id,
        visibleTo: ['landlord', 'tenant'],
        tags: ['receipt', 'rent'],
      },
      {
        name: 'Riverside House Rental Agreement - Unit B-1.pdf',
        category: 'agreement',
        description: 'Rental agreement with Bob Williams',
        fileUrl: 'https://example.com/docs/riverside-b1-agreement.pdf',
        fileSize: 312400,
        mimeType: 'application/pdf',
        propertyId: property2._id,
        unitId: unit3._id,
        tenancyId: tenancy2._id,
        uploadedBy: landlord._id,
        visibleTo: ['landlord', 'tenant'],
        tags: ['agreement', 'b-1'],
      },
      {
        name: 'Sunset Apartments Ownership Deed.pdf',
        category: 'other',
        description: 'Property ownership verification record (landlord only)',
        fileUrl: 'https://example.com/docs/sunset-ownership-deed.pdf',
        fileSize: 512000,
        mimeType: 'application/pdf',
        propertyId: property1._id,
        uploadedBy: landlord._id,
        visibleTo: ['landlord'],
        tags: ['ownership', 'private'],
      },
    ]);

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