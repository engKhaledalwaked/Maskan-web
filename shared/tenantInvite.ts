interface TenantInviteOptions {
  /** Tenant phone in E.164 (+9627XXXXXXXX) or any form containing the digits. */
  tenantPhone: string
  ownerName: string
  propertyTitle: string
  siteUrl: string
}

/** Arabic WhatsApp invitation from the owner asking an unregistered tenant to join Maskan. */
export function buildTenantInviteMessage({
  ownerName,
  propertyTitle,
  siteUrl,
}: Omit<TenantInviteOptions, 'tenantPhone'>) {
  const registerUrl = `${siteUrl.replace(/\/+$/, '')}/auth/register`
  return [
    `مرحباً، معك ${ownerName}، مالك العقار «${propertyTitle}».`,
    'أدير العقار الآن عبر منصة مسكن، وأدعوك لإنشاء حسابك عليها بنفس رقم هاتفك لتأكيد استئجارك ومتابعة الإيجار والتواصل معي بسهولة.',
    `رابط التسجيل: ${registerUrl}`,
  ].join('\n')
}

/** wa.me link to the tenant with the invitation pre-filled, or null if the phone has no digits. */
export function buildTenantInviteLink(options: TenantInviteOptions): string | null {
  const digits = options.tenantPhone.replace(/\D/g, '').replace(/^00/, '')
  if (!digits) return null
  return `https://wa.me/${digits}?text=${encodeURIComponent(buildTenantInviteMessage(options))}`
}
