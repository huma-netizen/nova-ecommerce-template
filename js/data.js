/* ==========================================================================
   NOVA — data.js
   Centralized product catalog. All images are local (no third-party requests).
   ========================================================================== */

window.NovaData = {
  categories: [
    { id: 'audio', name: 'Audio', image: 'images/categories/category-audio.jpg', blurb: 'Headphones, earbuds and speakers' },
    { id: 'wearables', name: 'Wearables', image: 'images/categories/category-wearables.jpg', blurb: 'Watches and bands for every day' },
    { id: 'smarthome', name: 'Smart Home', image: 'images/categories/category-smarthome.jpg', blurb: 'Hubs and speakers for your space' },
    { id: 'photography', name: 'Photography', image: 'images/banners/promo-banner.jpg', blurb: 'Cameras and studio displays' },
    { id: 'accessories', name: 'Accessories', image: 'images/products/orbit-watch.jpg', blurb: 'Bands, chargers and desk gear' }
  ],

  products: [
    {
      id: 'aurora-x',
      name: 'Aurora X Wireless Headphones',
      category: 'audio',
      price: 299,
      oldPrice: 349,
      rating: 4.9,
      reviewCount: 214,
      stock: 45,
      isNew: false,
      isBestSeller: true,
      description: 'Experience spatial audio like never before. The Aurora X features active noise cancellation, 40-hour battery life, and a feather-light titanium frame.',
      features: ['Active Noise Cancellation', '40h Battery Life', 'Titanium Frame', 'Bluetooth 5.3'],
      images: [
        'images/products/aurora-x.jpg',
        'images/banners/hero-banner.jpg'
      ],
      colors: ['Midnight Black', 'Arctic White', 'Navy Blue'],
      sizes: []
    },
    {
      id: 'orbit-2',
      name: 'Orbit 2 Smart Watch',
      category: 'wearables',
      price: 429,
      oldPrice: null,
      rating: 4.8,
      reviewCount: 156,
      stock: 12,
      isNew: false,
      isBestSeller: true,
      description: 'Your health, on your wrist. The Orbit 2 tracks your sleep, workouts, and heart rate with medical-grade precision.',
      features: ['ECG Heart Monitor', '7-day Battery', 'Always-on AMOLED', 'Water resistant 50m'],
      images: [
        'images/products/orbit-watch.jpg',
        'images/categories/category-wearables.jpg'
      ],
      colors: ['Graphite', 'Silver', 'Gold'],
      sizes: ['40mm', '44mm']
    },
    {
      id: 'pulse-360',
      name: 'Pulse 360 Smart Speaker',
      category: 'smarthome',
      price: 179,
      oldPrice: 199,
      rating: 4.6,
      reviewCount: 98,
      stock: 0,
      isNew: false,
      isBestSeller: true,
      description: 'Room-filling sound in a compact, fabric-wrapped cylinder. The Pulse 360 adapts to your environment automatically.',
      features: ['360° Sound', 'Smart Home Hub', 'Wi-Fi & Bluetooth', 'Voice Assistant built-in'],
      images: [
        'images/products/pulse-speaker.jpg',
        'images/categories/category-smarthome.jpg'
      ],
      colors: ['Charcoal', 'Chalk'],
      sizes: []
    },
    {
      id: 'lumen-camera',
      name: 'Lumen Mirrorless Camera',
      category: 'photography',
      price: 1299,
      oldPrice: 1499,
      rating: 4.7,
      reviewCount: 73,
      stock: 8,
      isNew: false,
      isBestSeller: true,
      description: 'Capture the world in stunning detail. The Lumen features a 45MP full-frame sensor and 8K video recording.',
      features: ['45MP Full-Frame Sensor', '8K Video', 'In-body Stabilization', 'Dual Card Slots'],
      images: [
        'images/products/lumen-camera.jpg',
        'images/banners/promo-banner.jpg'
      ],
      colors: ['Black'],
      sizes: []
    },
    {
      id: 'studio-pro',
      name: 'Studio Pro Reference Headphones',
      category: 'audio',
      price: 499,
      oldPrice: null,
      rating: 5.0,
      reviewCount: 12,
      stock: 20,
      isNew: true,
      isBestSeller: false,
      description: 'The flat frequency response trusted by audio engineers. Hear your mix exactly as it is.',
      features: ['Flat Frequency Response', 'Open-back design', 'Detachable cable', 'Memory foam earcups'],
      images: [
        'images/products/studio-pro.jpg',
        'images/categories/category-audio.jpg'
      ],
      colors: ['Matte Black'],
      sizes: []
    },
    {
      id: 'air-earbuds',
      name: 'Air Wireless Earbuds',
      category: 'audio',
      price: 149,
      oldPrice: null,
      rating: 4.4,
      reviewCount: 45,
      stock: 60,
      isNew: true,
      isBestSeller: false,
      description: 'Featherweight earbuds with instant pairing and sweat resistance. Perfect for the gym or the commute.',
      features: ['IPX5 Water Resistant', '24h Total Battery', 'Instant Pairing', 'Touch Controls'],
      images: ['images/products/air-earbuds.jpg'],
      colors: ['White', 'Black'],
      sizes: []
    },
    {
      id: 'orbit-band',
      name: 'Orbit Woven Band',
      category: 'accessories',
      price: 59,
      oldPrice: null,
      rating: 4.9,
      reviewCount: 88,
      stock: 150,
      isNew: true,
      isBestSeller: false,
      description: 'A comfortable, breathable woven nylon band for your Orbit watch.',
      features: ['Woven Nylon', 'Sweat Resistant', 'Adjustable Fit'],
      images: ['images/products/orbit-watch.jpg'],
      colors: ['Midnight', 'Sand', 'Olive'],
      sizes: ['40mm', '44mm']
    },
    {
      id: 'nexus-hub',
      name: 'Nexus Smart Hub',
      category: 'smarthome',
      price: 249,
      oldPrice: null,
      rating: 4.5,
      reviewCount: 32,
      stock: 25,
      isNew: true,
      isBestSeller: false,
      description: 'The central brain of your smart home. Connects all your devices and manages automations locally.',
      features: ['Local Automation', 'Zigbee & Thread', 'Matter Compatible', 'Ethernet & Wi-Fi'],
      images: ['images/products/nexus-hub.jpg'],
      colors: ['White'],
      sizes: []
    },
    {
      id: 'sonic-desk',
      name: 'Sonic Desk Speakers',
      category: 'audio',
      price: 349,
      oldPrice: null,
      rating: 4.7,
      reviewCount: 64,
      stock: 15,
      isNew: false,
      isBestSeller: false,
      description: 'Compact near-field monitors for your desk setup.',
      features: ['3-inch Woofers', 'Silk Dome Tweeters', 'Class D Amplifier'],
      images: ['images/products/sonic-desk.jpg'],
      colors: ['Black', 'Walnut'],
      sizes: []
    },
    {
      id: 'vision-monitor',
      name: 'Vision 4K Monitor',
      category: 'photography',
      price: 699,
      oldPrice: 799,
      rating: 4.8,
      reviewCount: 120,
      stock: 10,
      isNew: false,
      isBestSeller: false,
      description: '27-inch 4K display with 99% sRGB color accuracy.',
      features: ['27-inch 4K', '99% sRGB', 'USB-C 90W', 'Ergonomic Stand'],
      images: ['images/products/vision-monitor.jpg'],
      colors: ['Silver'],
      sizes: []
    },
    {
      id: 'orbit-charger',
      name: 'Orbit Magnetic Charger',
      category: 'accessories',
      price: 39,
      oldPrice: null,
      rating: 4.3,
      reviewCount: 210,
      stock: 100,
      isNew: false,
      isBestSeller: false,
      description: 'Fast, magnetic wireless charging for your Orbit watch.',
      features: ['15W Fast Charge', 'Magnetic Snap', 'Braided Cable'],
      images: ['images/products/orbit-charger.jpg'],
      colors: ['White'],
      sizes: []
    },
    {
      id: 'aero-mouse',
      name: 'Aero Precision Mouse',
      category: 'accessories',
      price: 89,
      oldPrice: 99,
      rating: 4.6,
      reviewCount: 88,
      stock: 40,
      isNew: false,
      isBestSeller: false,
      description: 'Ergonomic, ultra-lightweight wireless mouse for creators.',
      features: ['58g Weight', '26K DPI Sensor', '70h Battery'],
      images: ['images/products/aero-mouse.jpg'],
      colors: ['Black', 'White'],
      sizes: []
    }
  ]
};
