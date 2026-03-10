/**
 * Mock Guide Service
 *
 * Provides sample digital guide data for development.
 */

import type { DigitalGuide } from '@/types/guide'

// ============================================================================
// Paris Property Guide (Le Petit Nid - access code: ABC123)
// ============================================================================

const parisGuide: DigitalGuide = {
  id: 'guide-paris-001',
  propertyId: 'prop-001',
  propertyName: 'Le Petit Nid',
  propertyPhotoUrl: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=800',
  lastUpdated: '2026-01-30T10:00:00Z',
  language: 'en',

  welcome: {
    message: `Welcome to Le Petit Nid! We're so excited to host you in our cozy Parisian apartment in the heart of Le Marais.

This neighborhood is one of the most vibrant in Paris, with amazing cafés, boutiques, and historic sites just steps away.

We've put together this guide to help you make the most of your stay. Don't hesitate to reach out if you need anything!

Enjoy your Parisian adventure!`,
    hostName: 'Marie & Jean',
    hostPhotoUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200',
    tagline: 'Your home in the heart of Le Marais',
  },

  checkIn: {
    time: '3:00 PM',
    instructions: [
      {
        id: 'ci-1',
        order: 1,
        title: 'Find the building',
        description: 'Look for the green door at 42 Rue des Francs-Bourgeois. There\'s a small café called "Le Petit Zinc" on the ground floor.',
        mediaUrl: 'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?w=600',
        mediaType: 'image',
      },
      {
        id: 'ci-2',
        order: 2,
        title: 'Enter the building code',
        description: 'On the keypad next to the door, enter the code to unlock the building entrance.',
        isImportant: true,
      },
      {
        id: 'ci-3',
        order: 3,
        title: 'Take the elevator to 4th floor',
        description: 'The elevator is on your left after entering. Press "4" - our apartment is 4B, the door on the right.',
      },
      {
        id: 'ci-4',
        order: 4,
        title: 'Open the lockbox',
        description: 'You\'ll find a small lockbox next to our door. Enter the code to retrieve the keys.',
        isImportant: true,
      },
      {
        id: 'ci-5',
        order: 5,
        title: 'Make yourself at home!',
        description: 'You\'ll find fresh flowers, a bottle of wine, and some French macarons as a welcome gift. Enjoy!',
      },
    ],
    address: {
      street: '42 Rue des Francs-Bourgeois',
      city: 'Paris',
      postalCode: '75004',
      country: 'France',
      coordinates: { lat: 48.8566, lng: 2.3522 },
    },
    directions: [
      {
        from: 'Charles de Gaulle Airport (CDG)',
        instructions: 'Take the RER B train to Châtelet-Les Halles, then Metro line 1 to Saint-Paul station. The apartment is a 5-minute walk from there.',
        estimatedTime: '45-60 minutes',
      },
      {
        from: 'Gare du Nord',
        instructions: 'Take Metro line 4 to Châtelet, then line 1 to Saint-Paul station.',
        estimatedTime: '20 minutes',
      },
    ],
    parking: {
      available: true,
      type: 'street',
      location: 'Street parking available on nearby streets',
      instructions: 'Parking in Le Marais is limited. We recommend using the underground parking at Place des Vosges (5 min walk).',
      cost: '€4/hour or €30/day at the garage',
    },
  },

  essentials: {
    wifi: {
      networkName: 'LePetitNid_5G',
      password: 'Bienvenue2024!',
      speed: '300 Mbps fiber',
      routerLocation: 'Living room bookshelf, top shelf',
      instructions: 'Connect to the 5G network for best speeds. The 2.4G network is available for older devices.',
    },
    accessCodes: [
      { name: 'Building entrance', code: '4521B', instructions: 'Press code then push door firmly' },
      { name: 'Lockbox', code: '7890', instructions: 'Turn dial left to each number' },
    ],
    items: [
      { name: 'Extra towels & linens', location: 'Bedroom closet, top shelf', icon: '' },
      { name: 'Iron & ironing board', location: 'Hallway closet', icon: '' },
      { name: 'Umbrella', location: 'Coat rack by entrance', icon: '' },
      { name: 'Hair dryer', location: 'Bathroom drawer', icon: '' },
      { name: 'First aid kit', location: 'Kitchen cabinet above fridge', icon: '' },
      { name: 'Cleaning supplies', location: 'Under kitchen sink', icon: '' },
    ],
  },

  houseManual: {
    accommodationContent: `Make yourself at home! Here's a quick overview of what you'll find in the apartment.

The **kitchen** is fully equipped with everything you need to cook — there's a full **oven**, a **microwave**, and a **dishwasher**. All cookware, utensils, and basics are provided. For your morning coffee, you'll find a **Nespresso machine** ready to go — capsules are in the drawer nearby. Just pop one in, close the lever, and press the button.

There's a **Smart TV** in the living room — feel free to log into your own Netflix or streaming accounts. Also, a **dedicated workspace** with a comfortable desk and chair is set up for anyone who needs to get some work done.

The **heating and air conditioning** can be adjusted from the thermostat in the hallway — we recommend around 20°C in winter and 24°C in summer. Also, a **washing machine** is available if you need to do laundry during your stay — detergent is provided under the sink. You'll find a **hair dryer** in the bathroom drawer.

Outside, the **balcony** is perfect for a morning coffee or an evening drink. **Parking** is available on-site, and the building has an **elevator** for easy access.`,
    appliances: [
      {
        id: 'app-1',
        name: 'Nespresso Coffee Machine',
        icon: '',
        category: 'kitchen',
        instructions: '1. Fill water tank\n2. Insert capsule and close lever\n3. Press button for espresso (small) or lungo (large)\n4. Dispose capsule in drawer',
        tips: 'We\'ve left a variety of capsules for you. Our favorites are the purple ones (Arpeggio)!',
        brandModel: 'Nespresso Vertuo',
      },
      {
        id: 'app-2',
        name: 'Smart TV',
        icon: '',
        category: 'entertainment',
        instructions: '1. Press power button on remote\n2. Select your streaming app\n3. You can log into your own Netflix/Disney+ accounts',
        tips: 'French channels are available through the "TNT" app. HDMI ports available for your own devices.',
        brandModel: 'Samsung 55" Smart TV',
      },
      {
        id: 'app-3',
        name: 'Heating / AC',
        icon: '',
        category: 'climate',
        instructions: 'The Nest thermostat is in the hallway. Tap to see current temp, turn dial to adjust. Press to switch between heating/cooling modes.',
        tips: 'We recommend 20°C in winter, 24°C in summer. The apartment holds temperature well.',
        brandModel: 'Nest Learning Thermostat',
      },
      {
        id: 'app-4',
        name: 'Washing Machine',
        icon: '',
        category: 'laundry',
        instructions: '1. Load clothes (max 7kg)\n2. Add detergent to drawer\n3. Select "Coton" for regular wash or "Rapide 30" for quick wash\n4. Press Start',
        tips: 'Detergent pods are under the sink. Please don\'t overload!',
        brandModel: 'Bosch Serie 6',
        mediaUrl: 'https://images.unsplash.com/photo-1626806787461-102c1bfaaea1?w=400',
        mediaType: 'image',
      },
      {
        id: 'app-5',
        name: 'Dishwasher',
        icon: '',
        category: 'kitchen',
        instructions: '1. Rinse dishes before loading\n2. Add tablet to dispenser\n3. Select "Auto" program\n4. Press Start',
        tips: 'Tablets are under the sink. "Eco" mode takes 3 hours but saves energy.',
        brandModel: 'Miele',
      },
    ],
    rooms: [
      {
        name: 'Living Room',
        description: 'Bright and airy space with balcony overlooking the street',
        features: ['Smart TV', 'Bluetooth speaker', 'Sofa bed', 'Balcony access'],
        photoUrl: 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=600',
      },
      {
        name: 'Bedroom',
        description: 'Quiet bedroom with blackout curtains and queen bed',
        features: ['Queen bed', 'Blackout curtains', 'Reading lamps', 'Closet space'],
      },
      {
        name: 'Kitchen',
        description: 'Fully equipped kitchen with everything you need to cook',
        features: ['Full stove', 'Oven', 'Microwave', 'Coffee machine', 'All cookware'],
      },
    ],
  },

  houseRules: {
    rules: [
      { id: 'rule-1', text: 'No smoking inside the apartment', icon: '', isStrict: true },
      { id: 'rule-2', text: 'No parties or events', icon: '', isStrict: true },
      { id: 'rule-3', text: 'Remove shoes at entrance', icon: '' },
      { id: 'rule-4', text: 'Take out trash before checkout', icon: '' },
      { id: 'rule-5', text: 'Keep noise down in hallway', icon: '' },
      { id: 'rule-6', text: 'No candles or incense', icon: '', isStrict: true },
    ],
    quietHours: {
      start: '22:00',
      end: '08:00',
      description: 'Our neighbors are lovely but the building has thin walls. Please keep voices and TV low during these hours.',
    },
    policies: {
      smoking: { allowed: false, details: 'Smoking on the balcony only. €150 cleaning fee if we detect indoor smoking.' },
      pets: { allowed: false, details: 'Sorry, no pets allowed due to building rules.' },
      parties: { allowed: false, details: 'Maximum 4 guests at any time. No gatherings or events.' },
      additionalGuests: { allowed: true, details: 'Up to 4 guests included. Please register all guests.' },
    },
  },

  checkOut: {
    time: '11:00 AM',
    tasks: [
      { id: 'co-1', task: 'Strip the beds and leave linens in a pile', required: true },
      { id: 'co-2', task: 'Load and start the dishwasher', required: true },
      { id: 'co-3', task: 'Take out the trash (bins in courtyard)', required: true },
      { id: 'co-4', task: 'Close all windows and balcony door', required: true },
      { id: 'co-5', task: 'Turn off all lights and AC/heating', required: true },
      { id: 'co-6', task: 'Return keys to lockbox', required: true },
      { id: 'co-7', task: 'Leave a review if you enjoyed your stay!', required: false, details: 'We\'d really appreciate it!' },
    ],
    keyReturn: 'Please return all keys to the lockbox and scramble the code.',
    message: 'Thank you for staying with us! We hope you had a wonderful time in Paris. Safe travels, and we hope to host you again!',
  },

  emergency: {
    hostContact: {
      name: 'Marie Dupont',
      phone: '+33 6 12 34 56 78',
      email: 'marie@lepetitniid.com',
      availableHours: '8am - 10pm',
      preferredMethod: 'whatsapp',
    },
    backupContact: {
      name: 'Jean (Co-host)',
      phone: '+33 6 98 76 54 32',
      availableHours: '24/7 for emergencies',
    },
    emergencyNumbers: [
      { service: 'General Emergency', number: '112', icon: '' },
      { service: 'Police', number: '17', icon: '' },
      { service: 'Fire Department', number: '18', icon: '' },
      { service: 'Medical Emergency (SAMU)', number: '15', icon: '' },
    ],
    nearbyServices: [
      {
        type: 'hospital',
        name: 'Hôpital Saint-Antoine',
        address: '184 Rue du Faubourg Saint-Antoine',
        phone: '+33 1 49 28 20 00',
        distance: '1.2 km',
        hours: '24/7',
      },
      {
        type: 'pharmacy',
        name: 'Pharmacie du Marais',
        address: '58 Rue de Rivoli',
        phone: '+33 1 42 72 03 23',
        distance: '400m',
        hours: 'Mon-Sat 9am-8pm',
      },
      {
        type: 'urgent_care',
        name: 'SOS Médecins Paris',
        address: 'Home visits available',
        phone: '+33 1 47 07 77 77',
        distance: 'Home visit',
        hours: '24/7',
      },
    ],
    propertyEmergency: {
      fireExtinguisher: 'Kitchen, next to the fridge',
      firstAidKit: 'Kitchen cabinet above fridge',
      circuitBreaker: 'Hallway closet, behind the door',
      waterShutoff: 'Under bathroom sink',
      gasShutoff: 'Behind stove, red valve',
    },
  },

  upsells: {
    items: [
      {
        id: 'up-1',
        name: 'Late Check-out',
        description: 'Stay until 2pm instead of 11am',
        price: '€30',
        icon: '',
        category: 'checkout',
        contactToBook: true,
      },
      {
        id: 'up-2',
        name: 'Airport Transfer',
        description: 'Private car to/from CDG or Orly',
        price: 'From €60',
        icon: '',
        category: 'service',
        contactToBook: true,
      },
      {
        id: 'up-3',
        name: 'Grocery Pre-stocking',
        description: 'Arrive to a full fridge',
        price: 'From €50 + groceries',
        icon: '',
        category: 'service',
        contactToBook: true,
      },
    ],
    directBookingPromo: {
      code: 'RETURNGUEST15',
      discount: '15% off',
      message: 'Book directly with us next time and save 15%!',
    },
  },

  theme: {
    primaryColor: '#2D5A5A',
    accentColor: '#D4A574',
  },
}

// ============================================================================
// Chamonix Property Guide (Chalet Alpin - access code: XYZ789)
// ============================================================================

const chamonixGuide: DigitalGuide = {
  id: 'guide-chamonix-001',
  propertyId: 'prop-003',
  propertyName: 'Chalet Alpin',
  propertyPhotoUrl: 'https://images.unsplash.com/photo-1518780664697-55e3ad937233?w=800',
  lastUpdated: '2026-01-28T14:00:00Z',
  language: 'en',

  welcome: {
    message: `Bienvenue to Chalet Alpin! We're thrilled to welcome you to our mountain home in beautiful Chamonix.

Whether you're here to ski, hike, or simply relax with stunning Mont Blanc views, we hope this chalet becomes your perfect alpine retreat.

The mountains are calling – enjoy every moment!`,
    hostName: 'Pierre & Sophie',
    hostPhotoUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200',
    tagline: 'Your alpine escape at the foot of Mont Blanc',
  },

  checkIn: {
    time: '4:00 PM',
    instructions: [
      {
        id: 'ci-1',
        order: 1,
        title: 'Drive to the chalet',
        description: 'Follow GPS to 156 Route des Praz. The chalet has a wooden "Chalet Alpin" sign.',
        mediaUrl: 'https://images.unsplash.com/photo-1520984032042-162d526883e0?w=600',
        mediaType: 'image',
      },
      {
        id: 'ci-2',
        order: 2,
        title: 'Park in the driveway',
        description: 'Pull into the driveway on the right side of the chalet. Space for 2 cars.',
      },
      {
        id: 'ci-3',
        order: 3,
        title: 'Find the key safe',
        description: 'The key safe is on the wall to the left of the front door, behind the wood pile.',
        isImportant: true,
      },
      {
        id: 'ci-4',
        order: 4,
        title: 'Enter the code',
        description: 'Enter the 4-digit code to retrieve the keys. There are 2 keys inside.',
        isImportant: true,
      },
      {
        id: 'ci-5',
        order: 5,
        title: 'Warm up by the fire!',
        description: 'Wood is stacked on the porch. We\'ve left kindling and matches by the fireplace. Hot chocolate is in the kitchen!',
      },
    ],
    address: {
      street: '156 Route des Praz',
      city: 'Chamonix-Mont-Blanc',
      postalCode: '74400',
      country: 'France',
      coordinates: { lat: 45.9237, lng: 6.8694 },
    },
    directions: [
      {
        from: 'Geneva Airport',
        instructions: 'Take the A40 motorway towards Chamonix. Exit at "Chamonix Nord" and follow signs to Les Praz. Total drive ~1hr 15min.',
        estimatedTime: '1 hour 15 minutes',
      },
      {
        from: 'Chamonix Town Center',
        instructions: 'Head north on Route des Praz. The chalet is 3km from the center, on the right side.',
        estimatedTime: '7 minutes',
      },
    ],
    parking: {
      available: true,
      type: 'free',
      location: 'Private driveway',
      instructions: '2 parking spots available in the driveway. Additional street parking if needed.',
    },
  },

  essentials: {
    wifi: {
      networkName: 'ChaletAlpin',
      password: 'MontBlanc2024',
      speed: '100 Mbps',
      instructions: 'WiFi works throughout the chalet. Signal may be weaker on the terrace.',
    },
    accessCodes: [
      { name: 'Key safe', code: '3847' },
    ],
    items: [
      { name: 'Ski boot warmers', location: 'Ski room by entrance', icon: '' },
      { name: 'Sleds', location: 'Garage', icon: '' },
      { name: 'Board games', location: 'Living room cabinet', icon: '' },
      { name: 'Extra blankets', location: 'Each bedroom closet', icon: '' },
      { name: 'Firewood', location: 'Covered porch', icon: '' },
      { name: 'Snow boots (various sizes)', location: 'Mudroom', icon: '' },
    ],
  },

  houseManual: {
    accommodationContent: `We've done our best to make this chalet feel like a home away from home. Here's what's waiting for you.

The **kitchen** is fully equipped for cooking hearty mountain meals — there's a full **oven**, **microwave**, and all the cookware you'll need. For your morning coffee, a **Nespresso machine** is ready to go with capsules in the drawer nearby.

The highlight of the living room is the **wood fireplace** — firewood is stacked on the covered porch. Just make sure the damper is open before lighting. There's also a **Smart TV** with streaming apps if you'd prefer a quieter evening.

The **underfloor heating** keeps the whole chalet warm — controls are on the thermostat panel in the hallway. We recommend 21°C for comfortable warmth. A **washing machine** and **dryer** are available in the utility room — detergent is provided.

Outside, the **hot tub** on the terrace is heated and ready for you — please shower before use. You'll also find a **BBQ grill** set up on the deck, and there's a **ski room** by the entrance with boot warmers for your gear.`,
    appliances: [
      {
        id: 'app-1',
        name: 'Wood Fireplace',
        icon: '',
        category: 'climate',
        instructions: '1. Open the flue (lever on right)\n2. Place kindling and 2-3 logs\n3. Light from bottom\n4. Close glass doors once burning well\n5. Add logs as needed',
        tips: 'Use the bellows to get it going! Keep flue open while fire burns. Close when fully extinguished.',
        mediaUrl: 'https://images.unsplash.com/photo-1544476503-f5e5cf697c9b?w=400',
        mediaType: 'image',
      },
      {
        id: 'app-2',
        name: 'Hot Tub',
        icon: '',
        category: 'outdoor',
        instructions: '1. Remove cover (fold towards house)\n2. Check temperature (should be 38°C)\n3. Shower before entering\n4. Max 20 minutes at a time\n5. Replace cover when done',
        tips: 'The best time is after skiing with the snow falling around you! Don\'t forget to shower first.',
        isImportant: true,
      },
      {
        id: 'app-3',
        name: 'Sauna',
        icon: '',
        category: 'outdoor',
        instructions: '1. Turn on 30 min before use\n2. Set temp to 80°C\n3. Pour water on stones for steam\n4. Cool down outside or shower between sessions\n5. Turn off when done',
        tips: 'Traditional Finnish sauna! There\'s a bucket and ladle inside.',
      },
      {
        id: 'app-4',
        name: 'Underfloor Heating',
        icon: '',
        category: 'climate',
        instructions: 'Controlled by thermostat in hallway. Set your preferred temperature. Takes ~30 min to adjust.',
        tips: 'We recommend 21°C. The fireplace will add extra warmth!',
      },
      {
        id: 'app-5',
        name: 'Raclette Machine',
        icon: '',
        category: 'kitchen',
        instructions: '1. Place on table\n2. Put cheese in pans underneath\n3. Grill meat/veggies on top\n4. Scrape melted cheese onto potatoes!',
        tips: 'A must-do in the Alps! Get raclette cheese from the fromagerie in town.',
      },
    ],
    rooms: [
      {
        name: 'Master Bedroom',
        description: 'King bed with stunning Mont Blanc views',
        features: ['King bed', 'Ensuite bathroom', 'Balcony', 'Mountain views'],
      },
      {
        name: 'Bunk Room',
        description: 'Perfect for kids with 2 bunk beds',
        features: ['4 single beds', 'Mountain decor', 'Reading lights'],
      },
      {
        name: 'Ski Room',
        description: 'Store and dry all your gear',
        features: ['Boot warmers', 'Ski racks', 'Helmet hooks', 'Heated floor'],
      },
    ],
  },

  houseRules: {
    rules: [
      { id: 'rule-1', text: 'Remove ski boots at entrance', icon: '' },
      { id: 'rule-2', text: 'Shower before hot tub/sauna', icon: '', isStrict: true },
      { id: 'rule-3', text: 'Keep fireplace screen closed', icon: '', isStrict: true },
      { id: 'rule-4', text: 'No smoking inside', icon: '', isStrict: true },
      { id: 'rule-5', text: 'Close hot tub cover after use', icon: '' },
      { id: 'rule-6', text: 'Respect quiet hours for neighbors', icon: '' },
    ],
    quietHours: {
      start: '22:00',
      end: '07:00',
      description: 'Mountain mornings start early! Please keep noise down.',
    },
    policies: {
      smoking: { allowed: false, details: 'Outside on terrace only' },
      pets: { allowed: true, details: 'Dogs welcome! €30 cleaning fee. Keep off furniture.', fee: '€30' },
      parties: { allowed: false, details: 'Family gatherings OK, no large parties' },
      additionalGuests: { allowed: true, details: 'Max 8 guests as listed' },
    },
  },

  checkOut: {
    time: '10:00 AM',
    tasks: [
      { id: 'co-1', task: 'Ensure fireplace is completely out', required: true, details: 'Close flue once cold' },
      { id: 'co-2', task: 'Cover the hot tub', required: true },
      { id: 'co-3', task: 'Turn off sauna', required: true },
      { id: 'co-4', task: 'Run dishwasher', required: true },
      { id: 'co-5', task: 'Take trash to bins by road', required: true },
      { id: 'co-6', task: 'Close all windows and shutters', required: true },
      { id: 'co-7', task: 'Leave ski equipment in ski room', required: false },
      { id: 'co-8', task: 'Return keys to safe and scramble code', required: true },
    ],
    keyReturn: 'Return keys to the key safe and scramble the numbers.',
    message: 'Thank you for choosing Chalet Alpin! We hope the mountains treated you well. Safe travels down the valley!',
  },

  emergency: {
    hostContact: {
      name: 'Pierre Martin',
      phone: '+33 6 55 44 33 22',
      email: 'pierre@chaletalpin.fr',
      availableHours: '7am - 10pm',
      preferredMethod: 'phone',
    },
    backupContact: {
      name: 'Sophie (Co-host)',
      phone: '+33 6 77 88 99 00',
      availableHours: '24/7 emergencies',
    },
    emergencyNumbers: [
      { service: 'General Emergency', number: '112', icon: '' },
      { service: 'Mountain Rescue (PGHM)', number: '04 50 53 16 89', icon: '' },
      { service: 'SAMU', number: '15', icon: '' },
      { service: 'Police', number: '17', icon: '' },
    ],
    nearbyServices: [
      {
        type: 'hospital',
        name: 'Hôpital de Chamonix',
        address: '509 Route des Pélerins',
        phone: '+33 4 50 53 84 00',
        distance: '4 km',
        hours: '24/7',
      },
      {
        type: 'pharmacy',
        name: 'Pharmacie du Mont-Blanc',
        address: '87 Rue du Docteur Paccard',
        phone: '+33 4 50 53 04 50',
        distance: '3 km',
        hours: 'Mon-Sat 9am-7pm',
      },
    ],
    propertyEmergency: {
      fireExtinguisher: 'Kitchen and by fireplace',
      firstAidKit: 'Hallway closet',
      circuitBreaker: 'Utility room in basement',
      waterShutoff: 'Basement, red valve',
    },
  },

  upsells: {
    items: [
      {
        id: 'up-1',
        name: 'Ski Pass Delivery',
        description: 'We\'ll have your ski passes ready on arrival',
        price: 'Pass cost + €10 service',
        icon: '',
        category: 'service',
        contactToBook: true,
      },
      {
        id: 'up-2',
        name: 'Private Ski Instructor',
        description: 'Certified instructor for your group',
        price: 'From €250/half-day',
        icon: '',
        category: 'experience',
        contactToBook: true,
      },
      {
        id: 'up-3',
        name: 'Raclette Evening',
        description: 'Traditional raclette dinner delivered',
        price: '€35/person',
        icon: '',
        category: 'experience',
        contactToBook: true,
      },
      {
        id: 'up-4',
        name: 'Late Check-out',
        description: 'Stay until 2pm',
        price: '€50',
        icon: '',
        category: 'checkout',
        contactToBook: true,
      },
    ],
  },

  theme: {
    primaryColor: '#4A5D4A',
    accentColor: '#C9A86C',
  },
}

// ============================================================================
// Nice Test Guide — uses Overpass API for real nearby places (no curated data)
// ============================================================================

const niceGuide: DigitalGuide = {
  id: 'guide-nice-001',
  propertyId: 'prop-nice',
  propertyName: 'Villa Méditerranée',
  propertyPhotoUrl: 'https://images.unsplash.com/photo-1533104816931-20fa691ff6ca?w=800',
  lastUpdated: '2026-02-20T10:00:00Z',
  language: 'en',
  welcome: {
    message: 'Welcome to Villa Méditerranée! Enjoy the sea breeze and the vibrant Nice lifestyle.',
    hostName: 'Gaspard',
    tagline: 'Your Mediterranean escape on the Côte d\'Azur',
  },
  checkIn: {
    time: '3:00 PM',
    instructions: [
      { id: 'ci-1', order: 1, title: 'Find the villa', description: 'The villa is on Promenade des Anglais, look for the blue shutters.' },
      { id: 'ci-2', order: 2, title: 'Enter the code', description: 'Use the lockbox code to get the keys.', isImportant: true },
    ],
    address: {
      street: '42 Promenade des Anglais',
      city: 'Nice',
      postalCode: '06000',
      country: 'France',
      coordinates: { lat: 43.6947, lng: 7.2653 },
    },
  },
  essentials: {
    wifi: { networkName: 'VillaMed_5G', password: 'Sunshine2026!' },
    items: [],
  },
  houseManual: { appliances: [] },
  houseRules: {
    rules: [{ id: 'r1', text: 'No smoking inside', isStrict: true }],
    policies: {
      smoking: { allowed: false },
      pets: { allowed: false },
      parties: { allowed: false },
      additionalGuests: { allowed: true },
    },
  },
  checkOut: {
    time: '11:00 AM',
    tasks: [{ id: 'co-1', task: 'Leave keys in lockbox', required: true }],
  },
  emergency: {
    hostContact: { name: 'Gaspard', phone: '+33 6 00 00 00 00' },
    emergencyNumbers: [{ service: 'Emergency', number: '112', icon: '' }],
    nearbyServices: [],
  },
}

// ============================================================================
// Guide Service
// ============================================================================

const guides: Record<string, DigitalGuide> = {
  'ABC123': parisGuide,
  'XYZ789': chamonixGuide,
  'NICE01': niceGuide,
}

// Also check localStorage for guides created during host-web onboarding
function getLocalStorageGuides(): Record<string, DigitalGuide> {
  try {
    const stored = localStorage.getItem('needs-guides')
    if (stored) return JSON.parse(stored)
  } catch { /* ignore */ }
  return {}
}

export async function getGuideByAccessCode(accessCode: string): Promise<DigitalGuide | null> {
  // Simulate network delay
  await new Promise(resolve => setTimeout(resolve, 300))
  // Check in-memory mock guides first, then localStorage
  return guides[accessCode] || getLocalStorageGuides()[accessCode] || null
}

export async function getGuideByPropertyId(propertyId: string): Promise<DigitalGuide | null> {
  await new Promise(resolve => setTimeout(resolve, 300))

  for (const guide of Object.values(guides)) {
    if (guide.propertyId === propertyId) {
      return guide
    }
  }
  return null
}

export async function updateGuide(propertyId: string, updates: Partial<DigitalGuide>): Promise<DigitalGuide> {
  await new Promise(resolve => setTimeout(resolve, 500))

  for (const [code, guide] of Object.entries(guides)) {
    if (guide.propertyId === propertyId) {
      guides[code] = { ...guide, ...updates, lastUpdated: new Date().toISOString() }
      return guides[code]
    }
  }

  throw new Error('Guide not found')
}
