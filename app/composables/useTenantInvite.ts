import { buildTenantInviteLink } from '~~/shared/tenantInvite'

/** WhatsApp invitation link from the signed-in owner to an unregistered tenant. */
export function useTenantInvite() {
  const { user } = useAuth()
  const config = useRuntimeConfig()

  function inviteLink(tenantPhone: string | null | undefined, propertyTitle: string) {
    if (!tenantPhone) return null
    const ownerName = [user.value?.firstName, user.value?.lastName].filter(Boolean).join(' ').trim()
    return buildTenantInviteLink({
      tenantPhone,
      ownerName: ownerName || 'مالك العقار',
      propertyTitle,
      siteUrl: String(config.public.siteUrl || window.location.origin),
    })
  }

  return { inviteLink }
}
