import { mockAuthService } from './mock/authService'
import { mockDashboardService } from './mock/dashboardService'
import { mockPropertyService } from './mock/propertyService'
import { mockEscalationService } from './mock/escalationService'
import { realChatService } from '../services/real/chatService'

export const authService = mockAuthService // Auth always mock for now (guest auth not needed for MVP)
export const dashboardService = mockDashboardService // Dashboard always uses mock for now
export const propertyService = mockPropertyService // Property uses mock for now
export const chatService = realChatService
export const escalationService = mockEscalationService // Escalation uses mock for now
