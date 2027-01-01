import { ByokNotice } from '@/components/byok-notice'
import { BYOK_NOTICE } from '@/lib/chat-notice'
import { auth } from '@/auth'
import { LoginButton } from '@/components/login-button'
import { LoginForm } from '@/components/login-form'
import { Separator } from '@/components/ui/separator'
import { returnPath } from '@/lib/return-path'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

export default async function SignInPage({
  searchParams
}: {
  searchParams: { reason?: string; redirectedFrom?: string }
}) {
  // Check if Supabase is configured
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    return (
      <div className="flex h-[calc(100vh-theme(spacing.16))] flex-col items-center justify-center py-10">
        <div className="w-full max-w-sm text-center">
          <h1 className="mb-4 text-2xl font-bold text-gray-900">
            Authentication Not Available
          </h1>
          <p className="mb-6 text-gray-600">
            The authentication service is being configured. Please check back
            soon.
          </p>
          <a
            href="/"
            className="inline-flex items-center rounded-lg bg-action px-4 py-2 text-action-foreground hover:bg-action-hover"
          >
            Return to Home
          </a>
        </div>
      </div>
    )
  }

  const cookieStore = cookies()
  const session = await auth({ cookieStore })

  if (session?.user) {
    redirect(returnPath(searchParams.redirectedFrom))
  }

  return (
    <div className="flex h-[calc(100vh-theme(spacing.16))] flex-col items-center justify-center py-10">
      <div className="w-full max-w-sm">
        {searchParams.reason === 'download-requires-auth' && (
          <div className="mb-4 rounded-lg border border-primary-200 bg-primary-50 p-4">
            <p className="text-sm text-primary-800">
              Please sign in to download research documents. This helps us
              maintain our researcher mailing list.
            </p>
          </div>
        )}
        {(searchParams.reason === 'chat' || searchParams.redirectedFrom?.startsWith('/chat')) && (
          <div className="mb-4">
            <ByokNotice markdown={BYOK_NOTICE} />
          </div>
        )}
        <LoginForm action="sign-in" />
        <Separator className="my-4" />
        <div className="flex justify-center">
          <LoginButton />
        </div>
      </div>
    </div>
  )
}
