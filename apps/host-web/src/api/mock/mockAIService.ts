/**
 * Mock AI Generation Service
 *
 * Generates COMPLETE guides: colors from photos, all modules, full customization.
 * User gets a ready-to-publish guide with just Airbnb URL + 5 questions.
 */

import type { AIGenerationService } from '../aiService'
import type {
  AIGenerationContext,
  AIGenerationResult,
  AIGenerationProgress,
  GuideSectionType,
  GeneratedGuideSection,
} from '@/types/aiGeneration'

const SIMULATED_DELAY = 600 // ms per step

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

class MockAIService implements AIGenerationService {
  async generateGuide(
    context: AIGenerationContext,
    onProgress?: (progress: AIGenerationProgress) => void
  ): Promise<AIGenerationResult> {
    // Step 1: Analyze property
    onProgress?.({
      step: 'initializing',
      progress: 0,
      message: 'Analyzing property and photos...',
    })
    await delay(SIMULATED_DELAY)

    // Step 2: Extract colors from photos
    onProgress?.({
      step: 'analyzing',
      progress: 15,
      message: 'Extracting colors from property photos...',
    })
    await delay(SIMULATED_DELAY)
    const colors = this.extractColorsFromPhotos(context)

    // Step 3: Select template
    onProgress?.({
      step: 'analyzing',
      progress: 25,
      message: 'Selecting perfect template...',
    })
    await delay(SIMULATED_DELAY)
    const templateId = this.selectTemplate(context)

    // Step 4: Generate content for all modules
    const sections: GeneratedGuideSection[] = []
    const moduleData: Record<string, Record<string, unknown>> = {}
    const enabledModules: string[] = ['welcome-message', 'check-in', 'check-out']

    // Welcome
    onProgress?.({
      step: 'generating',
      progress: 35,
      message: 'Writing welcome message...',
      currentSection: 'welcome',
    })
    await delay(SIMULATED_DELAY)
    sections.push(this.generateWelcomeSection(context))
    moduleData['welcome-message'] = {
      message: sections[sections.length - 1].content,
    }

    // Check-in
    onProgress?.({
      step: 'generating',
      progress: 45,
      message: 'Creating check-in instructions...',
      currentSection: 'checkin',
    })
    await delay(SIMULATED_DELAY)
    sections.push(this.generateCheckinSection(context))
    moduleData['check-in'] = {
      time: '15:00',
      instructions: sections[sections.length - 1].content,
    }

    // Check-out
    onProgress?.({
      step: 'generating',
      progress: 55,
      message: 'Preparing check-out details...',
      currentSection: 'checkout',
    })
    await delay(SIMULATED_DELAY)
    sections.push(this.generateCheckoutSection(context))
    const checkoutContent = sections[sections.length - 1].content
    moduleData['check-out'] = {
      time: '11:00',
      tasks: checkoutContent.split('\n').filter(line => line.trim() && line.startsWith('□')).map(line => line.replace('□ ', '')),
    }

    // Rules
    onProgress?.({
      step: 'generating',
      progress: 60,
      message: 'Writing house rules...',
      currentSection: 'rules',
    })
    await delay(SIMULATED_DELAY)
    sections.push(this.generateRulesSection(context))
    moduleData['practical-info'] = {
      content: sections[sections.length - 1].content,
    }
    enabledModules.push('practical-info')

    // Accommodation
    onProgress?.({
      step: 'generating',
      progress: 70,
      message: 'Describing your space...',
      currentSection: 'accommodation',
    })
    await delay(SIMULATED_DELAY)
    sections.push(this.generateAccommodationSection(context))

    // Generate module data based on property amenities (from Airbnb import)
    let progress = 70
    if (context.amenities?.length) {
      for (const amenity of context.amenities) {
        progress += (25 / context.amenities.length)
        onProgress?.({
          step: 'generating',
          progress: Math.min(progress, 95),
          message: `Setting up ${amenity}...`,
        })
        await delay(SIMULATED_DELAY * 0.5)

        const amenityModule = this.generateAmenityModule(amenity, context)
        if (amenityModule) {
          enabledModules.push(amenityModule.moduleId)
          moduleData[amenityModule.moduleId] = amenityModule.data
        }
      }
    }

    // Validation
    onProgress?.({
      step: 'validating',
      progress: 95,
      message: 'Validating guide quality...',
    })
    await delay(SIMULATED_DELAY)

    // Complete
    onProgress?.({
      step: 'complete',
      progress: 100,
      message: 'Complete guide ready!',
    })

    // Calculate completeness
    const sectionsNeedingInput = sections.filter(s => s.needsInput).length
    const completenessScore = Math.round(((sections.length - sectionsNeedingInput) / sections.length) * 100)

    return {
      sections,
      customization: {
        templateId,
        colors,
        bookletTitle: context.propertyName,
        bookletSubtitle: `Your home in ${context.location.city}`,
      },
      enabledModules: Array.from(new Set(enabledModules)),
      moduleData,
      completenessScore,
    }
  }

  async regenerateSection(
    section: GuideSectionType,
    context: AIGenerationContext
  ): Promise<string> {
    await delay(SIMULATED_DELAY * 2)
    const generatedSection = this.generateSectionByType(section, context)
    return generatedSection.content
  }

  async validateContent(content: string): Promise<boolean> {
    const badWords = ['fuck', 'shit', 'damn']
    return !badWords.some(word => content.toLowerCase().includes(word))
  }

  // --- Color Extraction ---

  private extractColorsFromPhotos(context: AIGenerationContext): { primary: string; accent: string; background: string } {
    const prefs = context.preferences
    const vibe = prefs?.vibe || 'friendly'

    // Simulate color extraction based on property type + vibe
    const colorSchemes: Record<string, Record<string, { primary: string; accent: string; background: string }>> = {
      apartment: {
        friendly: { primary: '215 70% 55%', accent: '185 70% 50%', background: '0 0% 100%' },
        professional: { primary: '220 30% 30%', accent: '215 20% 50%', background: '0 0% 98%' },
        warm: { primary: '25 85% 55%', accent: '35 90% 60%', background: '45 100% 98%' },
        casual: { primary: '200 75% 50%', accent: '160 70% 50%', background: '180 30% 98%' },
      },
      house: {
        friendly: { primary: '145 60% 45%', accent: '120 55% 50%', background: '0 0% 100%' },
        professional: { primary: '210 25% 35%', accent: '210 20% 55%', background: '210 20% 98%' },
        warm: { primary: '15 80% 50%', accent: '30 75% 55%', background: '40 60% 98%' },
        casual: { primary: '280 60% 55%', accent: '260 55% 60%', background: '280 20% 98%' },
      },
      villa: {
        friendly: { primary: '45 75% 50%', accent: '55 70% 55%', background: '60 40% 98%' },
        professional: { primary: '0 0% 20%', accent: '30 15% 40%', background: '30 10% 98%' },
        warm: { primary: '350 70% 50%', accent: '10 75% 55%', background: '30 60% 98%' },
        casual: { primary: '190 70% 50%', accent: '170 65% 55%', background: '180 25% 98%' },
      },
    }

    const propertyType = context.propertyType === 'condo' ? 'apartment' : context.propertyType || 'apartment'
    return colorSchemes[propertyType]?.[vibe] || colorSchemes.apartment.friendly
  }

  // --- Template Selection ---

  private selectTemplate(context: AIGenerationContext): string {
    const prefs = context.preferences
    const vibe = prefs?.vibe || 'friendly'

    // Select template based on property type + vibe
    if (vibe === 'professional' || prefs?.guestProfile?.includes('business')) {
      return 'minimalist'
    }
    if (vibe === 'warm' || prefs?.guestProfile?.includes('families')) {
      return 'warm-cozy'
    }
    if (vibe === 'casual' || prefs?.guestProfile?.includes('solo')) {
      return 'classic-clean'
    }
    if (prefs?.guestProfile?.includes('couples')) {
      return 'elegant-serif'
    }
    return 'modern-essential'
  }

  // --- Amenity Module Generation ---

  private generateAmenityModule(amenity: string, context: AIGenerationContext): { moduleId: string; data: Record<string, unknown> } | null {
    const prefs = context.preferences
    const detailLevel = prefs?.detailLevel || 'standard'

    const a = amenity.toLowerCase()
    switch (a) {
      case 'wifi':
      case 'wi-fi':
        return {
          moduleId: 'wifi',
          data: {
            networkName: '[YOUR_WIFI_NETWORK]',
            password: '[YOUR_WIFI_PASSWORD]',
          },
        }

      default:
        // Match common raw Airbnb amenity strings
        if (a.includes('parking')) {
          return {
            moduleId: 'practical-info',
            data: {
              content: detailLevel === 'comprehensive'
                ? '**Parking**\n\nFree street parking is available nearby. [ADD_SPECIFIC_INSTRUCTIONS]. Please note parking regulations and any permit requirements.'
                : '**Parking**\n\nStreet parking available. [ADD_INSTRUCTIONS]',
            },
          }
        }
        if (a.includes('workspace') || a.includes('desk')) {
          return {
            moduleId: 'practical-info',
            data: { content: '**Workspace**\n\nDedicated workspace with desk and comfortable chair. High-speed WiFi available.' },
          }
        }
        if (a.includes('pool') && !a.includes('hot')) {
          return {
            moduleId: 'around-me',
            data: {
              title: 'Pool Access',
              content: detailLevel === 'comprehensive'
                ? 'Pool hours: [ADD_HOURS]. Please follow pool rules. Towels provided. Children must be supervised.'
                : 'Pool available. Hours: [ADD_HOURS]. Please follow posted rules.',
            },
          }
        }
        if (a.includes('hot tub') || a.includes('jacuzzi')) {
          return {
            moduleId: 'around-me',
            data: { title: 'Hot Tub', content: 'Private hot tub available. Temperature set to 102°F. Please shower before use.' },
          }
        }
        if (a.includes('pet')) {
          return {
            moduleId: 'practical-info',
            data: { content: '**Pet Policy**\n\nPets are welcome! Please keep them off furniture and clean up after them.' },
          }
        }
        if (a.includes('ev charg')) {
          return {
            moduleId: 'practical-info',
            data: { content: '**EV Charging**\n\nElectric vehicle charging station available. [ADD_INSTRUCTIONS_AND_LOCATION]' },
          }
        }
        return null
    }
  }

  // --- Content Generation ---

  private generateSectionByType(
    section: GuideSectionType,
    context: AIGenerationContext
  ): GeneratedGuideSection {
    switch (section) {
      case 'welcome':
        return this.generateWelcomeSection(context)
      case 'rules':
        return this.generateRulesSection(context)
      case 'manual':
        return this.generateManualSection(context)
      case 'checkin':
        return this.generateCheckinSection(context)
      case 'checkout':
        return this.generateCheckoutSection(context)
      case 'accommodation':
        return this.generateAccommodationSection(context)
    }
  }

  private generateWelcomeSection(context: AIGenerationContext): GeneratedGuideSection {
    const prefs = context.preferences
    const vibe = prefs?.vibe || 'friendly'
    const detailLevel = prefs?.detailLevel || 'standard'
    const hostingStyle = prefs?.hostingStyle || 'personal'

    const greeting = {
      friendly: `Welcome to ${context.propertyName}!`,
      professional: `Welcome to ${context.propertyName}.`,
      warm: `Welcome to ${context.propertyName}! We're so happy you're here.`,
      casual: `Hey there! Welcome to ${context.propertyName}!`,
    }[vibe]

    const intro = hostingStyle === 'personal'
      ? `We're ${context.hostName}, and we're thrilled to host you in our ${context.propertyType} in ${context.location.city}, ${context.location.country}.`
      : `This ${context.propertyType} is in ${context.location.city}, ${context.location.country}.`

    const details = detailLevel === 'simple'
      ? context.description.slice(0, 150) + '...'
      : detailLevel === 'comprehensive'
      ? `${context.description}\n\nWe've prepared everything for your stay. Every detail has been chosen with your comfort in mind.`
      : context.description

    const closing = hostingStyle === 'personal'
      ? `If you need anything, we're here to help!\n\nEnjoy ${context.location.city}!`
      : `Everything you need is in this guide. Enjoy your stay!`

    return {
      section: 'welcome',
      content: `${greeting}\n\n${intro} ${details}\n\n${closing}`,
      confidence: 0.95,
      needsInput: false,
    }
  }

  private generateRulesSection(context: AIGenerationContext): GeneratedGuideSection {
    const prefs = context.preferences
    const vibe = prefs?.vibe || 'friendly'
    const detailLevel = prefs?.detailLevel || 'standard'

    const intro = {
      friendly: `A few guidelines to keep things great for everyone.`,
      professional: `Please review the following house rules.`,
      warm: `A few simple things to keep in mind during your stay.`,
      casual: `Just the basics to keep things smooth.`,
    }[vibe]

    let rules = ''
    if (detailLevel === 'simple') {
      rules = `No smoking indoors. Quiet hours after 10 PM. Only booked guests allowed. No parties. Please tidy up before check-out.`
    } else if (detailLevel === 'comprehensive') {
      rules = `No smoking indoors — please step outside. Quiet hours after 10 PM.\n\nOnly booked guests allowed — reach out if plans change. No parties or large gatherings.\n\nBefore check-out: run the dishwasher, take out rubbish, strip the beds. No deep clean needed — just leave things tidy.`
    } else {
      rules = `No smoking indoors. Quiet hours after 10 PM.\n\nOnly booked guests allowed — contact us if plans change. No parties.\n\nBefore check-out: wash dishes, take out rubbish, strip beds.`
    }

    const closing = vibe === 'professional'
      ? `Your cooperation is appreciated.`
      : `Thank you for respecting our home!`

    return {
      section: 'rules',
      content: `${intro}\n\n${rules}\n\n${closing}`,
      confidence: 0.90,
      needsInput: false,
    }
  }

  private generateManualSection(_context: AIGenerationContext): GeneratedGuideSection {
    return {
      section: 'manual',
      content: `WiFi: [YOUR_WIFI_NETWORK], password: [YOUR_WIFI_PASSWORD].\n\nThe kitchen has a coffee maker, microwave, fridge, and all cookware. Feel free to use everything.\n\nHeating/cooling controls are in the hallway — set to your preference.`,
      confidence: 0.75,
      needsInput: true,
      placeholders: ['YOUR_WIFI_NETWORK', 'YOUR_WIFI_PASSWORD'],
    }
  }

  private generateAccommodationSection(context: AIGenerationContext): GeneratedGuideSection {
    const prefs = context.preferences
    const vibe = prefs?.vibe || 'friendly'
    const amenities = context.amenities || []
    const propType = context.propertyType || 'apartment'

    // Categorize amenities for prose generation
    const al = amenities.map(a => a.toLowerCase())
    const hasKitchen = al.some(a => a.includes('kitchen') || a.includes('oven') || a.includes('stove') || a.includes('microwave') || a.includes('dishwasher') || a.includes('refrigerator') || a.includes('fridge'))
    const hasCoffee = al.some(a => a.includes('coffee') || a.includes('espresso') || a.includes('nespresso'))
    const hasLaundry = al.some(a => a.includes('washer') || a.includes('dryer') || a.includes('laundry'))
    const hasTV = al.some(a => a.includes('tv') || a.includes('television') || a.includes('netflix') || a.includes('streaming'))
    const hasAC = al.some(a => a.includes('air condition') || a.includes('ac') || a.includes('a/c') || a.includes('cooling'))
    const hasHeating = al.some(a => a.includes('heat') || a.includes('radiator') || a.includes('thermostat'))
    const hasPool = al.some(a => a.includes('pool') && !a.includes('hot'))
    const hasHotTub = al.some(a => a.includes('hot tub') || a.includes('jacuzzi'))
    const hasBalcony = al.some(a => a.includes('balcon') || a.includes('terrace') || a.includes('patio'))
    const hasWorkspace = al.some(a => a.includes('workspace') || a.includes('desk') || a.includes('office'))
    const hasParking = al.some(a => a.includes('parking') || a.includes('garage'))
    const hasGarden = al.some(a => a.includes('garden') || a.includes('yard') || a.includes('backyard'))
    const hasBBQ = al.some(a => a.includes('bbq') || a.includes('barbecue') || a.includes('grill'))
    const hasHairDryer = al.some(a => a.includes('hair dryer') || a.includes('hairdryer') || a.includes('blow dryer'))
    const hasIron = al.some(a => a.includes('iron'))
    const hasElevator = al.some(a => a.includes('elevator') || a.includes('lift'))
    const hasGym = al.some(a => a.includes('gym') || a.includes('fitness'))

    const intro = {
      friendly: `Make yourself at home! Here's a quick overview of what you'll find in the ${propType}.`,
      professional: `The ${propType} is fully equipped for a comfortable stay. Below is an overview of the key amenities at your disposal.`,
      warm: `We've done our best to make this ${propType} feel like a home away from home. Here's what's waiting for you.`,
      casual: `Here's the rundown of what you've got in the ${propType} — plenty to keep you comfortable.`,
    }[vibe] || `Make yourself at home! Here's what you'll find in the ${propType}.`

    const paragraphs: string[] = [intro]

    // Kitchen paragraph
    if (hasKitchen || hasCoffee) {
      let kitchen = 'The **kitchen** is fully equipped with everything you need to cook'
      if (al.some(a => a.includes('oven'))) kitchen += ' — there\'s a full **oven**'
      if (al.some(a => a.includes('microwave'))) kitchen += ', a **microwave**'
      if (al.some(a => a.includes('dishwasher'))) kitchen += ', and a **dishwasher**'
      kitchen += '. All cookware, utensils, and basics are provided.'
      if (hasCoffee) {
        kitchen += ' For your morning coffee, you\'ll find a **Nespresso machine** ready to go — capsules are in the drawer nearby. Just pop one in, close the lever, and press the button.'
      }
      paragraphs.push(kitchen)
    }

    // Entertainment & comfort paragraph
    const comfort: string[] = []
    if (hasTV) comfort.push('There\'s a **Smart TV** in the living room — feel free to log into your own Netflix or streaming accounts')
    if (hasWorkspace) comfort.push('a **dedicated workspace** with a comfortable desk and chair is set up for anyone who needs to get some work done')
    if (comfort.length > 0) {
      paragraphs.push(comfort.join('. Also, ') + '.')
    }

    // Climate & laundry paragraph
    const practical: string[] = []
    if (hasAC && hasHeating) {
      practical.push('The **heating and air conditioning** can be adjusted from the thermostat in the hallway — we recommend around 20°C in winter and 24°C in summer')
    } else if (hasAC) {
      practical.push('The **air conditioning** can be adjusted to your comfort — the controls are in the living area')
    } else if (hasHeating) {
      practical.push('The **heating** can be adjusted from the thermostat — we recommend around 20°C for a comfortable temperature')
    }
    if (hasLaundry) {
      practical.push('a **washing machine** is available if you need to do laundry during your stay — detergent is provided under the sink')
    }
    if (hasHairDryer) {
      practical.push('you\'ll find a **hair dryer** in the bathroom drawer')
    }
    if (hasIron) {
      practical.push('an **iron and ironing board** are in the closet')
    }
    if (practical.length > 0) {
      paragraphs.push(practical.join('. Also, ') + '.')
    }

    // Outdoor / building amenities paragraph
    const outdoor: string[] = []
    if (hasBalcony) outdoor.push('the **balcony** is perfect for a morning coffee or an evening drink')
    if (hasGarden) outdoor.push('the **garden** is yours to enjoy throughout your stay')
    if (hasPool) outdoor.push('the **swimming pool** is available for guests — please follow the posted guidelines')
    if (hasHotTub) outdoor.push('there\'s a **hot tub** — please shower before use and enjoy it responsibly')
    if (hasBBQ) outdoor.push('a **BBQ grill** is set up outside for you to use')
    if (hasParking) outdoor.push('**parking** is available on-site')
    if (hasElevator) outdoor.push('the building has an **elevator** for easy access')
    if (hasGym) outdoor.push('there\'s a **gym** in the building available to guests')
    if (outdoor.length > 0) {
      const outdoorIntro = (hasBalcony || hasGarden || hasPool) ? 'Outside, ' : 'Good to know: '
      paragraphs.push(outdoorIntro + outdoor.join('. Also, ') + '.')
    }

    // Fallback if barely any amenities matched
    if (paragraphs.length <= 1) {
      paragraphs.push(`The ${propType} comes with all the essentials for a comfortable stay. The kitchen is equipped for cooking, heating and cooling are adjustable, and fresh linens and towels are provided.`)
    }

    return {
      section: 'accommodation',
      content: paragraphs.join('\n\n'),
      confidence: amenities.length > 3 ? 0.9 : 0.7,
      needsInput: false,
    }
  }

  private generateCheckinSection(context: AIGenerationContext): GeneratedGuideSection {
    const prefs = context.preferences
    const detailLevel = prefs?.detailLevel || 'standard'
    const hostingStyle = prefs?.hostingStyle || 'personal'
    const city = context.location.city || 'the city'
    const propType = context.propertyType || 'apartment'

    let prose = `Check-in begins at [YOUR_CHECK_IN_TIME]. Access instructions will be provided before your arrival so you can enter the ${propType} easily. The key can be found at [KEY_LOCATION]. The ${propType} is located at [FULL_ADDRESS].`

    if (detailLevel !== 'simple') {
      prose += `\n\nIf you are arriving from the airport, please follow these transportation instructions: [TRANSPORTATION_INSTRUCTIONS]. The neighbourhood is well connected, making it easy to get around and explore ${city}.`
    }

    if (detailLevel === 'comprehensive') {
      prose += `\n\nFresh linens, towels, and toiletries are provided for your stay. The kitchen is stocked with coffee, tea, and a few essentials to get you started.`
    } else if (detailLevel === 'standard') {
      prose += `\n\nFresh linens and towels are provided for your stay to ensure your comfort.`
    }

    if (hostingStyle === 'personal') {
      prose += `\n\nIf you experience any issues during your stay, feel free to call or text us at [YOUR_PHONE] and we will be happy to assist you.`
    } else {
      prose += `\n\nFor any assistance during your stay, reach us at [YOUR_PHONE].`
    }

    return {
      section: 'checkin',
      content: prose,
      confidence: 0.65,
      needsInput: true,
      placeholders: ['YOUR_CHECK_IN_TIME', 'KEY_LOCATION', 'FULL_ADDRESS', 'TRANSPORTATION_INSTRUCTIONS', 'YOUR_PHONE'],
    }
  }

  private generateCheckoutSection(context: AIGenerationContext): GeneratedGuideSection {
    const prefs = context.preferences
    const hostingStyle = prefs?.hostingStyle || 'personal'

    let prose = `Check-out is at [YOUR_CHECK_OUT_TIME]. Before you leave, please strip the beds, start the dishwasher if used, and take out the rubbish.`

    prose += `\n\nTurn off lights and heating, close the windows, and return the keys to [KEY_RETURN_LOCATION]. Make sure the door is locked behind you.`

    if (hostingStyle === 'personal') {
      prose += `\n\nThank you for staying with us — we hope you had a wonderful time! Safe travels. ${context.hostName}`
    } else {
      prose += `\n\nThank you for your stay. Safe travels.`
    }

    return {
      section: 'checkout',
      content: prose,
      confidence: 0.70,
      needsInput: true,
      placeholders: ['YOUR_CHECK_OUT_TIME', 'KEY_RETURN_LOCATION'],
    }
  }
}

export const mockAIService = new MockAIService()
