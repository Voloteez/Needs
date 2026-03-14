import { mockAuthService } from './mock/authService'
import { mockChatService } from './mock/chatService'
import { mockEscalationService } from './mock/escalationService'
import { mockPropertyService } from './mock/propertyService'
import { mockDashboardService } from './mock/dashboardService'
import { mockAIService } from './mock/mockAIService'
import { realAIService } from './real/aiService'

const useRealAI = import.meta.env.VITE_USE_REAL_AI === 'true'

import { realAuthService } from './auth'
import { realDashboardService } from './dashboard'
import { propertyService as realPropertyService } from './properties'

const useMocks = import.meta.env.VITE_USE_MOCKS === 'true'

export const authService = useMocks ? mockAuthService : realAuthService
export const dashboardService = useMocks ? mockDashboardService : realDashboardService
export const propertyService = useMocks ? mockPropertyService : realPropertyService

// These services still use mocks until real API clients are built
export const chatService = mockChatService
export const escalationService = mockEscalationService
export const aiService = useRealAI ? realAIService : mockAIService
