import type { GuideModuleState } from './types'

/**
 * Default module templates with rich, professional content.
 *
 * Each module starts with pre-written template text that hosts can customize.
 * Placeholders like [WiFi network name] indicate fields the host fills in.
 * Uses **bold** and *italic* markdown for rich text rendering.
 */

export const DEFAULT_MODULES: GuideModuleState[] = [
  {
    id: 'welcome-message',
    enabled: true,
    order: 0,
    data: {
      message: "Welcome! We're so glad you're here. You'll find check-in, WiFi, and everything you need in this guide — make yourself at home.",
    },
  },
  {
    id: 'wifi',
    enabled: true,
    order: 1,
    data: {
      networkName: '',
      password: '',
      speed: '',
      instructions: `There is **free Wi-Fi** in the property. The details are:

**Network (SSID):** [WiFi network name]
**Password:** [WiFi password]
**Internet speed / limits:** Not specified.

**Entertainment & streaming:** Any smart/streaming features (e.g., Smart TV apps) will require an internet connection. Streaming service accounts/sign-ins (if available) are typically personal — please use your own logins and remember to **sign out before check-out**.

We provide this service for your enjoyment and convenience. However, please note that you are responsible for its safe and appropriate use and compliance with all laws. If there is any loss of service, please contact us.

**Troubleshooting tips:**
- Make sure Wi-Fi is enabled on your device and that you are connected to the correct **network (SSID)**.
- If the connection is slow or drops, try toggling Wi-Fi off/on, or turning **Airplane Mode** on for 10 seconds and back off.
- Forget the network and reconnect, re-entering the password carefully.
- Move closer to the **router/access point** (walls and some appliances can reduce signal strength).
- Restart your device. If multiple devices are affected, restarting the router (**power off for 30 seconds**, then back on) often resolves the issue.
- If streaming buffers, close other bandwidth-heavy apps/devices, or lower the streaming quality.`,
    },
  },
  {
    id: 'digicode',
    enabled: true,
    order: 2,
    data: {
      content: `Access to the property is via a **secure entry system**.

**Building entrance code:** [Building code]
**Apartment/unit door:** [Door access method — key, lockbox, smart lock]
**Lockbox code** (if applicable): [Lockbox code]
**Lockbox location:** [Where the lockbox is — e.g., "to the left of the front door"]

**Important notes:**
- Please make sure the door is **fully closed** behind you when entering and leaving the building.
- **Do not share** entry codes with anyone outside your booking party.
- If you have any issues with the lock or access code, **contact us immediately**.
- For smart locks: the code is activated from the day of your check-in until check-out. It will not work outside those dates.

If you get locked out, **call us right away** and we will help you regain access as quickly as possible.`,
    },
  },
  {
    id: 'check-in',
    enabled: true,
    order: 3,
    data: {
      time: '15:00',
      instructions: `Your check-in time is from **[check-in time, e.g., 3:00 PM]**. If you need an early or late check-in, please contact us in advance and we will do our best to accommodate.

**How to reach the property:**
- **From the airport:** [Transport instructions — e.g., "Take the train to Central Station, then a 10-minute taxi"]
- **By car:** [Driving directions and parking instructions]
- **By public transport:** [Nearest station/stop and walking directions]

**Finding the property:**
[Describe the building — e.g., *"Look for the blue door next to the bakery at 42 Main Street. The apartment is on the 3rd floor, door B."*]

**Getting inside:**
1. [Step 1 — e.g., "Enter the building code on the keypad"]
2. [Step 2 — e.g., "Take the elevator to the 3rd floor"]
3. [Step 3 — e.g., "Open the lockbox to the left of the door, code: 1234"]
4. [Step 4 — e.g., "Use the key to open the apartment door"]

**What to expect on arrival:**
- The property will be **clean and ready** for you.
- **Fresh linens and towels** are provided.
- A **welcome pack** with basic supplies (soap, coffee/tea, etc.) is available.
- Please remove your shoes at the entrance.

If you have any trouble finding the property or getting in, **contact us immediately** and we will assist you.`,
    },
  },
  {
    id: 'check-out',
    enabled: true,
    order: 4,
    data: {
      time: '11:00',
      tasks: [
        'Strip the beds and leave linens in a pile',
        'Load and start the dishwasher (or wash dishes by hand)',
        'Take out the trash to the bins',
        'Close and lock all windows',
        'Turn off all lights, heating/AC, and appliances',
        'Return keys to the lockbox / leave on the table',
        'Make sure the front door is locked behind you',
      ],
      content: `Check-out time is **[check-out time, e.g., 11:00 AM]**. We kindly ask you to respect this time so we can prepare the property for the next guests.

Before you leave, please complete the **departure checklist** above. This helps us keep the property in great condition and avoid additional cleaning fees.

**Late check-out:** If you need to stay a bit longer, please ask us in advance. A late check-out may be possible depending on our schedule, and may be subject to a small fee.

**Luggage storage:** If your departure is later in the day, we may be able to arrange a place to store your bags. Just ask!

*Thank you for taking care of our home — we hope you had a wonderful stay and we'd love to host you again. Safe travels!*`,
    },
  },
  {
    id: 'arrival-info',
    enabled: true,
    order: 5,
    data: {
      content: `**Getting to the property:**

**From the airport:**
[Airport name] is approximately [distance/time] from the property.
- **By taxi/ride-share:** Approximately [price range], [duration]. We recommend [Uber/Bolt/local taxi service].
- **By public transport:** [Detailed instructions — e.g., *"Take the RER B train to Châtelet, then line 1 to Saint-Paul"*].
- **By airport shuttle:** [If applicable — shuttle service details].

**From the train station:**
[Station name] is approximately [distance/time] from the property.
- [Walking/metro/taxi instructions].

**By car:**
- **GPS address:** [Full address for GPS]
- [Approach instructions — e.g., *"Take exit 5 from the highway, follow signs to city center"*]

**Parking:**
- [Parking availability — free/paid, on-street/garage]
- [Specific parking instructions — e.g., *"Underground garage at Place X, €25/day"*]
- [Any permit or resident zone information]

**Public transport nearby:**
- **Nearest metro/bus stop:** [Name], [distance] walk
- **Useful lines:** [Line numbers and where they go]

We recommend downloading **Google Maps** or **Citymapper** before your arrival to help navigate the area.`,
    },
  },
  {
    id: 'departure-info',
    enabled: true,
    order: 6,
    data: {
      content: `**Departure & transport options:**

**To the airport:**
- **By taxi/ride-share:** Book your taxi the night before to avoid delays. Recommended services: [Uber/Bolt/local taxi]. Estimated cost: [price range], estimated time: [duration].
- **By public transport:** [Detailed instructions to airport].
- **Allow extra time:** We recommend leaving at least **2–3 hours** before your flight for international departures.

**To the train station:**
- [Directions and transport options to the nearest main station].

**Luggage storage:**
If your check-out is earlier than your departure, you can store luggage at:
- [Local luggage storage option — e.g., *"Nannybag at the train station, €6/day"*]
- Or ask us — we may be able to hold your bags.

**Tips for a smooth departure:**
- Check your flight/train status before leaving.
- Remember to collect all your belongings — check **under beds**, **in drawers**, and **in the bathroom**.
- If you've used any streaming services on the TV, please **sign out** of your accounts.
- Double-check that you have your **passport/ID**, **chargers**, and **keys**.

*We hope you had an amazing stay. Safe travels, and we'd love to host you again!*`,
    },
  },
  {
    id: 'around-me',
    enabled: true,
    order: 7,
    data: {
      content: `**Explore the neighborhood:**

Our property is located in **[neighborhood name]**, one of the most [vibrant / charming / quiet] areas of [city]. Here's what's nearby:

**Restaurants & dining:**
- [Restaurant 1 — name, cuisine, distance, one-line tip]
- [Restaurant 2]
- [Restaurant 3]
**Our top pick:** *[Host's personal recommendation and why]*

**Cafés & breakfast:**
- [Café 1 — name, specialty, distance]
- [Café 2]
**Best croissants:** *[Bakery name]*

**Bars & nightlife:**
- [Bar 1 — name, vibe, distance]
- [Bar 2]

**Grocery stores & essentials:**
- **Nearest supermarket:** [Name], [distance] walk
- **Nearest pharmacy:** [Name], [distance] walk
- **ATM:** [Location]

**Things to do:**
- [Attraction 1 — name, type, distance]
- [Attraction 2]
- [Attraction 3]
**Must-see:** *[Host's top recommendation]*

**Local tips:**
- *[Insider tip 1 — e.g., "The market on Saturday mornings is amazing"]*
- *[Insider tip 2 — e.g., "Ask for the daily special at Chez X — it's never on the menu"]*

Check the **Map tab** for an interactive map with all our recommendations and nearby places!`,
    },
  },
  {
    id: 'useful-numbers',
    enabled: true,
    order: 8,
    data: {
      content: `**Important contacts & numbers:**

**Your host:**
- **Name:** [Host name]
- **Phone:** [Host phone number]
- **Email:** [Host email]
- **Preferred contact method:** [WhatsApp / text / phone / email]
- **Available hours:** [e.g., "8 AM – 10 PM, emergencies anytime"]

**Co-host / backup contact:**
- **Name:** [Co-host name]
- **Phone:** [Co-host phone number]
- **Available:** [e.g., "24/7 for emergencies"]

**Emergency numbers:**
- **General emergency:** 112 (works across Europe)
- **Police:** [Local police number]
- **Fire department:** [Local fire number]
- **Medical emergency (ambulance):** [Local ambulance number]

**Nearby medical services:**
- **Nearest hospital:** [Name], [Address], [Phone], [Distance]
- **Nearest pharmacy:** [Name], [Address], [Opening hours], [Distance]
- **Nearest doctor/urgent care:** [Name], [Address], [Phone]

**Useful services:**
- **Taxi:** [Local taxi company name and phone]
- **Locksmith (emergency):** [Phone number]
- **Plumber (emergency):** [Phone number]

**Property-specific emergency info:**
- **Fire extinguisher:** [Location — e.g., *"Kitchen, under the sink"*]
- **First aid kit:** [Location]
- **Circuit breaker:** [Location — e.g., *"Hallway closet, behind the door"*]
- **Water shut-off valve:** [Location]
- **Gas shut-off** (if applicable): [Location]

In case of a serious emergency, **call 112 first**, then contact us immediately.`,
    },
  },
  {
    id: 'practical-info',
    enabled: true,
    order: 9,
    data: {
      content: `**House rules & practical information:**

**General rules:**
- **No smoking** inside the property. Smoking is only allowed [outside on the balcony/terrace / not allowed at all]. A cleaning fee of [amount] may apply if indoor smoking is detected.
- **No parties or events.** The property is intended for the guests listed in the booking only.
- **Maximum number of guests:** [max guests] as per your reservation.
- Please keep noise to a minimum, especially during **quiet hours** ([10 PM – 8 AM]).

**Kitchen:**
- The kitchen is fully equipped with [list key items — e.g., *"oven, microwave, dishwasher, coffee machine, toaster"*].
- Please wash dishes or load the dishwasher after use.
- **Basic supplies provided:** [e.g., *"salt, pepper, oil, coffee, tea, sugar"*]. Please replace anything you finish.
- Do not leave the stove or oven unattended.

**Bathroom:**
- **Towels and toiletries** are provided. Please do not use the white towels for makeup removal — colored towels are provided for that.
- If anything is clogged or not working, contact us rather than trying to fix it yourself.

**Laundry:**
- [Washer / washer-dryer] available. Detergent is [provided / under the sink].
- Please do not overload the machine.

**Heating & cooling:**
- Thermostat/controls are located [where]. We recommend **20°C in winter / 24°C in summer**.
- Please turn off heating/AC when you leave the property or open windows.

**Trash & recycling:**
- Trash bins are located [where — e.g., *"in the courtyard"* or *"on the curb for Tuesday collection"*].
- Please sort recycling: [local recycling rules].

**Pets:**
- [Pets are welcome / Pets are not allowed]. [If allowed: *"Please keep pets off furniture. A fee of [amount] applies."*]

**Safety:**
- **Do not leave candles, incense, or any open flame unattended.**
- Please **lock doors and windows** when leaving the property.
- The property is equipped with **smoke detectors** and a **fire extinguisher** — please do not tamper with them.

*Thank you for respecting our home and helping us maintain it for future guests!*`,
    },
  },
  {
    id: 'guestbook',
    enabled: false,
    order: 10,
    data: {
      content: `We'd love to hear about your stay!

If you enjoyed your time here, please consider leaving us a **review** on the platform you booked through. It helps us welcome more guests like you.

You can also leave a personal message in this **guestbook** section. We read every message and it truly makes our day.

*Thank you for being our guest!*`,
    },
  },
]
