import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { mockSettingsService } from '@/api/mock/settingsService'
import type {
  UpdateProfileRequest,
  UpdateAISettingsRequest,
  UpdateNotificationsRequest,
} from '@/types/settings'

export function useSettings() {
  const queryClient = useQueryClient()

  const {
    data: settings,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['settings'],
    queryFn: () => mockSettingsService.getSettings(),
    staleTime: 5 * 60 * 1000, // 5 minutes
  })

  const updateProfileMutation = useMutation({
    mutationFn: (data: UpdateProfileRequest) => mockSettingsService.updateProfile(data),
    onSuccess: (newSettings) => {
      queryClient.setQueryData(['settings'], newSettings)
    },
  })

  const updateAISettingsMutation = useMutation({
    mutationFn: (data: UpdateAISettingsRequest) => mockSettingsService.updateAISettings(data),
    onSuccess: (newSettings) => {
      queryClient.setQueryData(['settings'], newSettings)
    },
  })

  const updateNotificationsMutation = useMutation({
    mutationFn: (data: UpdateNotificationsRequest) => mockSettingsService.updateNotifications(data),
    onSuccess: (newSettings) => {
      queryClient.setQueryData(['settings'], newSettings)
    },
  })

  const triggerSyncMutation = useMutation({
    mutationFn: () => mockSettingsService.triggerSync(),
  })

  const changePasswordMutation = useMutation({
    mutationFn: ({ currentPassword, newPassword }: { currentPassword: string; newPassword: string }) =>
      mockSettingsService.changePassword(currentPassword, newPassword),
  })

  return {
    settings,
    isLoading,
    error,
    refetch,

    updateProfile: updateProfileMutation.mutate,
    isUpdatingProfile: updateProfileMutation.isPending,

    updateAISettings: updateAISettingsMutation.mutate,
    isUpdatingAISettings: updateAISettingsMutation.isPending,

    updateNotifications: updateNotificationsMutation.mutate,
    isUpdatingNotifications: updateNotificationsMutation.isPending,

    triggerSync: triggerSyncMutation.mutate,
    isSyncing: triggerSyncMutation.isPending,
    syncResult: triggerSyncMutation.data,

    changePassword: changePasswordMutation.mutate,
    isChangingPassword: changePasswordMutation.isPending,
    changePasswordError: changePasswordMutation.error,
  }
}

export function useLanguages() {
  return useQuery({
    queryKey: ['languages'],
    queryFn: () => mockSettingsService.getLanguages(),
    staleTime: Infinity, // Languages don't change
  })
}

export function useTimezones() {
  return useQuery({
    queryKey: ['timezones'],
    queryFn: () => mockSettingsService.getTimezones(),
    staleTime: Infinity, // Timezones don't change
  })
}
