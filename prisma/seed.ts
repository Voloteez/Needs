import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";

const prisma = new PrismaClient();

function buildGuideContent(propertyId: string, propertyName: string) {
  return {
    id: `guide-${propertyId}`,
    propertyId,
    propertyName,
    welcome: {
      message: "Welcome to our beautiful apartment in the heart of Le Marais! We're thrilled to host you in one of Paris's most vibrant neighborhoods. Make yourself at home and don't hesitate to reach out if you need anything.",
      hostName: "Gaspard Moulinier",
      tagline: "Your Parisian home away from home",
    },
    checkIn: {
      time: "3:00 PM",
      instructions: [
        { id: "ci-1", order: 1, title: "Find the building", description: "Look for the large green door at 42 Rue de Turenne." },
        { id: "ci-2", order: 2, title: "Enter the code", description: "Use the door code sent 24h before arrival." },
        { id: "ci-3", order: 3, title: "Take the elevator", description: "Go to the 3rd floor, apartment 3B." },
        { id: "ci-4", order: 4, title: "Get the keys", description: "Key safe is to the right of the apartment door.", isImportant: true },
      ],
      address: { street: "42 Rue de Turenne", city: "Paris", postalCode: "75003", country: "France", coordinates: { lat: 48.8566, lng: 2.3622 } },
      parking: { available: true, type: "garage", location: "Parking Vinci Saint-Antoine", cost: "~30 EUR/day" },
    },
    essentials: {
      wifi: { networkName: "LeMarais_Guest", password: "Paris2024Bienvenue", speed: "500 Mbps fiber", routerLocation: "Living room, behind the TV" },
      items: [
        { name: "Extra towels", location: "Hallway closet, top shelf" },
        { name: "First aid kit", location: "Bathroom cabinet, bottom shelf" },
      ],
    },
    houseManual: {
      appliances: [
        { id: "app-1", name: "Nespresso Machine", icon: "coffee", category: "kitchen", instructions: "Capsules in drawer below. Fill water tank. Press button — green = ready." },
        { id: "app-2", name: "Smart TV", icon: "tv", category: "entertainment", instructions: "Samsung remote. Netflix/Disney+/YouTube pre-installed." },
      ],
    },
    houseRules: {
      rules: [
        { id: "r-1", text: "No smoking inside (balcony OK)", icon: "ban", isStrict: true },
        { id: "r-2", text: "No parties or events", icon: "ban", isStrict: true },
        { id: "r-3", text: "Maximum 4 guests", icon: "users" },
      ],
      quietHours: { start: "22:00", end: "08:00" },
      policies: {
        smoking: { allowed: false, details: "Balcony only." },
        pets: { allowed: true, details: "With prior approval." },
        parties: { allowed: false },
        additionalGuests: { allowed: false },
      },
    },
    checkOut: {
      time: "11:00 AM",
      tasks: [
        { id: "co-1", task: "Leave keys on kitchen counter", required: true },
        { id: "co-2", task: "Start dishwasher if dishes used", required: true },
        { id: "co-3", task: "Close all windows", required: true },
      ],
      keyReturn: "Kitchen counter",
      message: "Thank you for staying with us! Safe travels!",
    },
    emergency: {
      hostContact: { name: "Gaspard Moulinier", phone: "+33 6 12 34 56 78", email: "gaspard@needs.ai" },
      emergencyNumbers: [
        { service: "European Emergency", number: "112" },
        { service: "Medical (SAMU)", number: "15" },
        { service: "Police", number: "17" },
      ],
      nearbyServices: [
        { type: "hospital", name: "Hôtel-Dieu", address: "1 Parvis Notre-Dame", distance: "15 min walk", hours: "24/7" },
      ],
    },
    recommendations: {
      items: [
        { id: "rec-1", name: "Breizh Café", category: "restaurant", description: "Amazing crepes", distance: "5 min walk", rating: 4.5 },
        { id: "rec-2", name: "Place des Vosges", category: "attraction", description: "Oldest planned square in Paris", distance: "2 min walk", rating: 4.8 },
      ],
    },
    lastUpdated: new Date().toISOString(),
    language: "en",
    template: {
      templateId: "modern-essential",
      colors: {
        primary: "220 65% 46%", secondary: "220 25% 96%", accent: "142 64% 38%",
        background: "0 0% 100%", surface: "220 25% 98%", text: "220 25% 12%", textSecondary: "220 10% 46%",
      },
      fonts: { heading: "system-ui, -apple-system, sans-serif", body: "system-ui, -apple-system, sans-serif" },
    },
  };
}

async function createGuideForProperty(propertyId: string, propertyName: string) {
  const accessCode = "MARAIS";
  const content = buildGuideContent(propertyId, propertyName);
  await prisma.guide.upsert({
    where: { propertyId },
    update: { content: JSON.stringify(content), accessCode, status: "published" },
    create: { propertyId, accessCode, content: JSON.stringify(content), templateId: "modern-essential", status: "published" },
  });
  console.log(`Guide created with access code: ${accessCode}`);
  console.log(`Guest guide URL: http://localhost:3001/${accessCode}`);
}

async function main() {
  console.log("Seeding demo data...");

  const passwordHash = await bcrypt.hash("Needs2026!", 10);

  // Create or update Gaspard (existing host with properties)
  const gaspard = await prisma.user.upsert({
    where: { email: "gaspard@needs.ai" },
    update: { passwordHash },
    create: {
      email: "gaspard@needs.ai",
      name: "Gaspard Moulinier",
      passwordHash,
    },
  });

  console.log(`Existing host: ${gaspard.email} (${gaspard.id})`);

  // Create or update new customer (empty account)
  const newUser = await prisma.user.upsert({
    where: { email: "new@needs.ai" },
    update: { passwordHash },
    create: {
      email: "new@needs.ai",
      name: "Sarah Chen",
      passwordHash,
    },
  });

  console.log(`New customer: ${newUser.email} (${newUser.id})`);

  // Check if property already exists for Gaspard
  const existingProperties = await prisma.property.findMany({
    where: { userId: gaspard.id },
  });

  if (existingProperties.length > 0) {
    console.log(`Gaspard already has ${existingProperties.length} properties. Skipping property creation.`);
    const prop = existingProperties[0];
    // Ensure guide exists for existing property
    const existingGuide = await prisma.guide.findUnique({ where: { propertyId: prop.id } });
    if (!existingGuide) {
      await createGuideForProperty(prop.id, prop.name);
      console.log(`Guide created for existing property: ${prop.id}`);
    } else {
      console.log(`Guide already exists: access code ${existingGuide.accessCode}`);
    }
    return;
  }

  // Create demo property with knowledge base for Gaspard
  const property = await prisma.property.create({
    data: {
      name: "Le Marais Luxury Apartment",
      description:
        "Beautiful 2-bedroom apartment in the heart of Le Marais, Paris. Steps from Place des Vosges, surrounded by galleries, cafes, and boutiques.",
      userId: gaspard.id,
      knowledge: {
        createMany: {
          data: [
            {
              category: "WiFi & Internet",
              question: "What's the WiFi password?",
              answer:
                'Network name: LeMarais_Guest\nPassword: Paris2024Bienvenue\n\nThe router is in the living room behind the TV. Speed is 500 Mbps fiber — perfect for streaming and video calls.',
            },
            {
              category: "WiFi & Internet",
              question: "Is there a Bluetooth speaker I can use?",
              answer:
                "Yes! There's a Sonos One speaker in the living room. Connect via the Sonos app (free download) or use AirPlay. Please keep volume reasonable after 10 PM.",
            },
            {
              category: "Check-in/Check-out",
              question: "How do I check in?",
              answer:
                "Check-in is from 3 PM. You'll receive a door code 24 hours before arrival via message. The building entrance is the large green door at 42 Rue de Turenne. Take the elevator to the 3rd floor, apartment 3B. The key safe is to the right of the door.",
            },
            {
              category: "Check-in/Check-out",
              question: "What time is check-out?",
              answer:
                "Check-out is at 11 AM. Please leave the keys on the kitchen counter, start the dishwasher if you've used dishes, take out any trash to the bins in the courtyard, and close all windows. No need to strip the beds.",
            },
            {
              category: "Parking",
              question: "Where can I park?",
              answer:
                "There's no private parking, but the nearest public garage is Parking Vinci Saint-Antoine at 71 Rue Saint-Antoine (5-minute walk). Rates are around 30 euros/day. Street parking in the area is very limited and enforced strictly. We recommend using metro/taxi in Paris!",
            },
            {
              category: "House Rules",
              question: "What are the house rules?",
              answer:
                "No smoking inside (balcony OK). No parties or events. Quiet hours 10 PM - 8 AM (Parisian buildings have thin walls!). Maximum 4 guests. No shoes on the white living room rug please. Pets welcome with prior approval.",
            },
            {
              category: "House Rules",
              question: "Is smoking allowed?",
              answer:
                "Smoking is not allowed inside the apartment. You're welcome to smoke on the balcony — there's an ashtray there. Please close the balcony door while smoking to prevent odor inside.",
            },
            {
              category: "Amenities",
              question: "What kitchen equipment is available?",
              answer:
                "The kitchen is fully equipped: Nespresso machine (capsules provided), kettle, toaster, full-size oven, induction cooktop, dishwasher, microwave, blender, pots/pans, and a complete set of dishes and utensils for 6 people. Fresh basics like salt, pepper, olive oil, and coffee are provided.",
            },
            {
              category: "Amenities",
              question: "Is there a washing machine?",
              answer:
                "Yes! There's a Bosch washer/dryer combo in the bathroom closet. Detergent pods are under the sink. Cycle guide: Quick wash = button 3, Normal = button 5. Drying takes about 2 hours on setting 2.",
            },
            {
              category: "Amenities",
              question: "Do you have extra towels or linens?",
              answer:
                "Fresh towels and linens are in the hallway closet, top shelf. Each guest gets 2 bath towels, 1 hand towel, and 1 washcloth. Extra blankets are on the bottom shelf. If you need more, just let me know!",
            },
            {
              category: "Local Recommendations",
              question: "What are the best restaurants nearby?",
              answer:
                "Our favorites:\n- Breizh Cafe (amazing crepes, 5 min walk)\n- Chez Janou (best chocolate mousse in Paris, 3 min)\n- Le Petit Marche (lovely French bistro for dinner, 2 min)\n- Miznon (Israeli street food, always a line but worth it, 4 min)\n- Le Comptoir de la Gastronomie (foie gras and wine, 10 min walk)\n\nBook dinner reservations in advance!",
            },
            {
              category: "Local Recommendations",
              question: "What should I visit nearby?",
              answer:
                "You're in one of Paris's best neighborhoods! Must-sees within walking distance:\n- Place des Vosges (2 min)\n- Musee Picasso (5 min)\n- Centre Pompidou (10 min)\n- Notre-Dame (15 min walk along the Seine)\n\nThe apartment is also 5 minutes from Saint-Paul metro (line 1) which takes you to the Louvre, Champs-Elysees, and Arc de Triomphe.",
            },
            {
              category: "Local Recommendations",
              question: "Where's the nearest supermarket?",
              answer:
                "Franprix at 10 Rue de Sevigne (3-minute walk, open 8AM-10PM Mon-Sat, 9AM-1PM Sunday). For a bigger shop, Carrefour City on Rue Saint-Antoine (5 min). For fresh produce, the Marche des Enfants Rouges (oldest covered market in Paris!) is a 7-minute walk — open Tue-Sun.",
            },
            {
              category: "Emergency",
              question: "What do I do in an emergency?",
              answer:
                "Emergency services: 112 (European emergency) or 15 (medical), 17 (police), 18 (fire). Nearest hospital: Hotel-Dieu (15 min walk, near Notre-Dame). For non-emergencies at the apartment (plumbing, electrical), contact the host directly and I'll make sure they respond ASAP.",
            },
            {
              category: "Other",
              question: "How does the heating/AC work?",
              answer:
                "The apartment has central heating and portable AC units. Heating: the thermostat is in the hallway — set your preferred temperature (we recommend 20-21C). AC units are in each bedroom — remotes are on the nightstands. Please turn off AC when you leave the apartment to save energy.",
            },
          ],
        },
      },
    },
  });

  console.log(`\nDemo property created: ${property.name} (${property.id})`);

  await createGuideForProperty(property.id, property.name);

  console.log(`\nDashboard: http://localhost:5173`);
  console.log(`\nLogin credentials:`);
  console.log(`  Existing host: gaspard@needs.ai / Needs2026!`);
  console.log(`  New customer:  new@needs.ai / Needs2026!`);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
