const dns = require('dns');
try {
  dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1']);
} catch (e) {}

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const mongoose = require('mongoose');

const User = require('../models/User');
const Shop = require('../models/Shop');
const Product = require('../models/Product');
const ShopProduct = require('../models/ShopProduct');

const newShopsData = [
  {
    seller: {
      name: 'Anil Gupta',
      email: 'seller_bengali@bharat.com',
      phone: '9811223301',
    },
    shop: {
      name: 'Bharat Quick Daily (Bengali Market)',
      phone: '9811223301',
      description: 'Fresh organic fruits, premium veggies and 10-minute dairy deliveries.',
      address: {
        street: 'Shop 4, Babar Road, Bengali Market',
        city: 'New Delhi',
        state: 'Delhi',
        pincode: '110001',
      },
      location: {
        type: 'Point',
        coordinates: [77.2310, 28.6295], // ~1.4 km from CP
      },
      deliveryRadiusKm: 10,
      isApproved: true,
      isOpen: true,
      commissionPercent: 10,
      rating: 4.8,
      bannerImage: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1000&q=80',
    },
  },
  {
    seller: {
      name: 'Sunil Verma',
      email: 'seller_janpath@bharat.com',
      phone: '9811223302',
    },
    shop: {
      name: 'Bharat Super Store (Janpath)',
      phone: '9811223302',
      description: 'Instant snacks, cold beverages, dairy and daily essentials at wholesale prices.',
      address: {
        street: 'Booth 12, Janpath Mini Market, Tolstoy Marg',
        city: 'New Delhi',
        state: 'Delhi',
        pincode: '110001',
      },
      location: {
        type: 'Point',
        coordinates: [77.2185, 28.6240], // ~1.0 km from CP
      },
      deliveryRadiusKm: 10,
      isApproved: true,
      isOpen: true,
      commissionPercent: 10,
      rating: 4.9,
      bannerImage: 'https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=1000&q=80',
    },
  },
  {
    seller: {
      name: 'Kailash Mehra',
      email: 'seller_gole@bharat.com',
      phone: '9811223303',
    },
    shop: {
      name: 'Bharat Kirana Hub (Gole Market)',
      phone: '9811223303',
      description: 'Classic neighborhood grocery hub with fastest 10-minute home delivery.',
      address: {
        street: 'Shop 28, Main Circle, Gole Market',
        city: 'New Delhi',
        state: 'Delhi',
        pincode: '110001',
      },
      location: {
        type: 'Point',
        coordinates: [77.2025, 28.6320], // ~1.4 km from CP
      },
      deliveryRadiusKm: 10,
      isApproved: true,
      isOpen: true,
      commissionPercent: 10,
      rating: 4.7,
      bannerImage: 'https://images.unsplash.com/photo-1604719312566-8912e9227c6a?auto=format&fit=crop&w=1000&q=80',
    },
  },
  {
    seller: {
      name: 'Deepak Arora',
      email: 'seller_paharganj@bharat.com',
      phone: '9811223304',
    },
    shop: {
      name: 'Bharat Fresh Mart (Paharganj)',
      phone: '9811223304',
      description: 'Daily fresh vegetables, kitchen staples, pulses, spices and cold drinks.',
      address: {
        street: 'Shop 105, Main Bazaar, Near RK Ashram Metro, Paharganj',
        city: 'New Delhi',
        state: 'Delhi',
        pincode: '110055',
      },
      location: {
        type: 'Point',
        coordinates: [77.2120, 28.6430], // ~1.2 km from CP
      },
      deliveryRadiusKm: 10,
      isApproved: true,
      isOpen: true,
      commissionPercent: 10,
      rating: 4.8,
      bannerImage: 'https://images.unsplash.com/photo-1534723452862-4c874018d66d?auto=format&fit=crop&w=1000&q=80',
    },
  },
  {
    seller: {
      name: 'Rajesh Singhal',
      email: 'seller_barakhamba@bharat.com',
      phone: '9811223305',
    },
    shop: {
      name: 'Bharat Express Grocery (Barakhamba)',
      phone: '9811223305',
      description: 'Superfast quick-commerce dark store for office and residential towers.',
      address: {
        street: 'Ground Floor, Vijaya Building, Barakhamba Road',
        city: 'New Delhi',
        state: 'Delhi',
        pincode: '110001',
      },
      location: {
        type: 'Point',
        coordinates: [77.2270, 28.6280], // ~1.1 km from CP
      },
      deliveryRadiusKm: 10,
      isApproved: true,
      isOpen: true,
      commissionPercent: 10,
      rating: 4.9,
      bannerImage: 'https://images.unsplash.com/photo-1583258292688-d0213dc5a3a8?auto=format&fit=crop&w=1000&q=80',
    },
  },
  {
    seller: {
      name: 'Harish Chawla',
      email: 'seller_karolbagh@bharat.com',
      phone: '9811223306',
    },
    shop: {
      name: 'Bharat Daily Needs (Karol Bagh)',
      phone: '9811223306',
      description: 'Complete range of packaged food, bakery, household essentials and personal care.',
      address: {
        street: 'Shop 52, Pusa Road, Near Karol Bagh Metro',
        city: 'New Delhi',
        state: 'Delhi',
        pincode: '110005',
      },
      location: {
        type: 'Point',
        coordinates: [77.1905, 28.6440], // ~2.8 km from CP
      },
      deliveryRadiusKm: 10,
      isApproved: true,
      isOpen: true,
      commissionPercent: 10,
      rating: 4.8,
      bannerImage: 'https://images.unsplash.com/photo-1588964895597-cfccd6e2dbf9?auto=format&fit=crop&w=1000&q=80',
    },
  },
  {
    seller: {
      name: 'Manish Malhotra',
      email: 'seller_khanmarket@bharat.com',
      phone: '9811223307',
    },
    shop: {
      name: 'Bharat Premium Grocery (Khan Market)',
      phone: '9811223307',
      description: 'Finest imported foods, gourmet cheese, fresh bakery and exotic farm produce.',
      address: {
        street: 'Shop 18-A, Middle Lane, Khan Market',
        city: 'New Delhi',
        state: 'Delhi',
        pincode: '110003',
      },
      location: {
        type: 'Point',
        coordinates: [77.2275, 28.6000], // ~3.7 km from CP
      },
      deliveryRadiusKm: 10,
      isApproved: true,
      isOpen: true,
      commissionPercent: 10,
      rating: 4.9,
      bannerImage: 'https://images.unsplash.com/photo-1579113800032-c38bd7635818?auto=format&fit=crop&w=1000&q=80',
    },
  },
  {
    seller: {
      name: 'Praveen Taneja',
      email: 'seller_rajendra@bharat.com',
      phone: '9811223308',
    },
    shop: {
      name: 'Bharat Mega Mart (Rajendra Place)',
      phone: '9811223308',
      description: 'Hyper-local supermarket packed with 1,000+ daily essentials and pantry items.',
      address: {
        street: 'Unit 6, Metro Complex, Rajendra Place',
        city: 'New Delhi',
        state: 'Delhi',
        pincode: '110008',
      },
      location: {
        type: 'Point',
        coordinates: [77.1780, 28.6420], // ~3.9 km from CP
      },
      deliveryRadiusKm: 10,
      isApproved: true,
      isOpen: true,
      commissionPercent: 10,
      rating: 4.7,
      bannerImage: 'https://images.unsplash.com/photo-1550989460-0adf9ea622e2?auto=format&fit=crop&w=1000&q=80',
    },
  },
];

async function seedNearbyShops() {
  try {
    const uri = process.env.MONGODB_URI;
    console.log('[Seed] Connecting to MongoDB...');
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
    console.log('[Seed] Connected successfully.');

    // Fetch master products
    const masterProducts = await Product.find({}).lean();
    console.log(`[Seed] Found ${masterProducts.length} master products.`);

    if (masterProducts.length === 0) {
      console.error('[Seed Error] Master products not found. Run base seed first.');
      process.exit(1);
    }

    let createdCount = 0;

    for (const item of newShopsData) {
      // 1. Create or find seller user
      let sellerUser = await User.findOne({ email: item.seller.email });
      if (!sellerUser) {
        sellerUser = await User.create({
          name: item.seller.name,
          email: item.seller.email,
          password: 'seller1234',
          phone: item.seller.phone,
          role: 'seller',
        });
        console.log(`[Seed] Created seller: ${sellerUser.name} (${sellerUser.email})`);
      }

      // 2. Create or update shop
      let existingShop = await Shop.findOne({ name: item.shop.name });
      if (!existingShop) {
        existingShop = await Shop.create({
          ...item.shop,
          owner: sellerUser._id,
        });
        console.log(`[Seed] Created shop: ${existingShop.name} at [${existingShop.location.coordinates.join(', ')}]`);
        createdCount++;
      } else {
        existingShop.isApproved = true;
        existingShop.isOpen = true;
        existingShop.location = item.shop.location;
        await existingShop.save();
        console.log(`[Seed] Updated existing shop: ${existingShop.name}`);
      }

      // 3. Populate ShopProduct inventory for this shop
      const inventoryItems = [];
      for (let i = 0; i < masterProducts.length; i++) {
        const prod = masterProducts[i];
        const existingInventory = await ShopProduct.findOne({ shop: existingShop._id, product: prod._id });
        if (!existingInventory) {
          const discount = prod.defaultPrice > 30 ? Math.round(prod.defaultPrice * 0.9) : null;
          inventoryItems.push({
            shop: existingShop._id,
            product: prod._id,
            price: prod.defaultPrice,
            discountPrice: discount,
            stock: 30 + (i * 5),
            isAvailable: true,
          });
        }
      }

      if (inventoryItems.length > 0) {
        await ShopProduct.insertMany(inventoryItems);
        console.log(`[Seed] Stocked ${inventoryItems.length} products for shop: ${existingShop.name}`);
      }
    }

    const totalApprovedShops = await Shop.countDocuments({ isApproved: true, isOpen: true });
    console.log(`\n[Seed Success] Done! Total approved active shops in DB: ${totalApprovedShops}`);
    process.exit(0);
  } catch (error) {
    console.error('[Seed Error]:', error);
    process.exit(1);
  }
}

seedNearbyShops();
